<#
.SYNOPSIS
  Runs the grandMA3 terminal under a pseudo-console (ConPTY) and appends its System Monitor output to a log.

.DESCRIPTION
  The 2.5 app_terminal block-buffers stdout when it is a pipe or a file, so live System Monitor lines never
  arrive. Under a console it is line-buffered, so the terminal gets a pseudo-console; its VT output is
  stripped of escape sequences and appended to the log, flushed on every read.
  Only "sysmon <ip>" is ever sent. Started by sysmon-listener.ps1 (Start); not meant to be run by hand.
#>
param(
    [Parameter(Mandatory = $true)][string]$Terminal,
    [Parameter(Mandatory = $true)][string]$Log,
    [string]$SessionIp = '127.0.0.1',
    [ValidateSet('sysmon', 'sysnow')][string]$Mode = 'sysnow',   # sysnow = live only, no history replay
    [int]$LifetimeSeconds = 86400
)

$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using Microsoft.Win32.SafeHandles;

public static class AbePty
{
    [StructLayout(LayoutKind.Sequential)] struct COORD { public short X; public short Y; }
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct STARTUPINFO
    {
        public int cb; public string lpReserved; public string lpDesktop; public string lpTitle;
        public int dwX, dwY, dwXSize, dwYSize, dwXCountChars, dwYCountChars, dwFillAttribute, dwFlags;
        public short wShowWindow, cbReserved2; public IntPtr lpReserved2, hStdInput, hStdOutput, hStdError;
    }
    [StructLayout(LayoutKind.Sequential)] struct STARTUPINFOEX { public STARTUPINFO StartupInfo; public IntPtr lpAttributeList; }
    [StructLayout(LayoutKind.Sequential)]
    struct PROCESS_INFORMATION { public IntPtr hProcess; public IntPtr hThread; public int dwProcessId; public int dwThreadId; }

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool CreatePipe(out IntPtr hRead, out IntPtr hWrite, IntPtr attrs, int size);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern int CreatePseudoConsole(COORD size, IntPtr hInput, IntPtr hOutput, uint flags, out IntPtr hPC);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool InitializeProcThreadAttributeList(IntPtr list, int count, int flags, ref IntPtr size);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool UpdateProcThreadAttribute(IntPtr list, uint flags, IntPtr attr, IntPtr value, IntPtr cb, IntPtr prev, IntPtr ret);
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    static extern bool CreateProcess(string app, StringBuilder cmd, IntPtr pa, IntPtr ta, bool inherit, uint flags,
        IntPtr env, string dir, ref STARTUPINFOEX si, out PROCESS_INFORMATION pi);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll")] static extern bool TerminateProcess(IntPtr h, uint code);
    [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr h, uint ms);
    [DllImport("kernel32.dll")] static extern void ClosePseudoConsole(IntPtr hPC);

    static readonly Regex Vt = new Regex("\u001b\\[[0-9;?]*[ -/]*[@-~]|\u001b\\][^\u0007]*\u0007|\u001b[()][A-Za-z0-9]", RegexOptions.Compiled);

    public static int Run(string terminal, string logPath, string mode, string ip, int lifetimeSeconds)
    {
        IntPtr inRead, inWrite, outRead, outWrite, hPC;
        if (!CreatePipe(out inRead, out inWrite, IntPtr.Zero, 0)) throw new Exception("CreatePipe in failed");
        if (!CreatePipe(out outRead, out outWrite, IntPtr.Zero, 0)) throw new Exception("CreatePipe out failed");
        COORD size; size.X = 250; size.Y = 50;
        int hr = CreatePseudoConsole(size, inRead, outWrite, 0, out hPC);
        if (hr != 0) throw new Exception("CreatePseudoConsole failed: 0x" + hr.ToString("X"));
        CloseHandle(inRead); CloseHandle(outWrite);

        IntPtr listSize = IntPtr.Zero;
        InitializeProcThreadAttributeList(IntPtr.Zero, 1, 0, ref listSize);
        IntPtr list = Marshal.AllocHGlobal(listSize);
        if (!InitializeProcThreadAttributeList(list, 1, 0, ref listSize)) throw new Exception("InitAttrList failed");
        if (!UpdateProcThreadAttribute(list, 0, (IntPtr)0x00020016, hPC, (IntPtr)IntPtr.Size, IntPtr.Zero, IntPtr.Zero))
            throw new Exception("UpdateProcThreadAttribute failed");

        STARTUPINFOEX si = new STARTUPINFOEX();
        si.StartupInfo.cb = Marshal.SizeOf(typeof(STARTUPINFOEX));
        si.lpAttributeList = list;
        PROCESS_INFORMATION pi;
        StringBuilder cmd = new StringBuilder("\"" + terminal + "\"");
        if (!CreateProcess(null, cmd, IntPtr.Zero, IntPtr.Zero, false, 0x00080000u, IntPtr.Zero, null, ref si, out pi))
            throw new Exception("CreateProcess failed: " + Marshal.GetLastWin32Error());

        FileStream input = new FileStream(new SafeFileHandle(inWrite, true), FileAccess.Write, 1, false);
        FileStream output = new FileStream(new SafeFileHandle(outRead, true), FileAccess.Read, 4096, false);
        FileStream log = new FileStream(logPath, FileMode.Append, FileAccess.Write, FileShare.ReadWrite);

        Thread sender = new Thread(delegate ()
        {
            Thread.Sleep(3000);
            byte[] b = Encoding.ASCII.GetBytes(mode + " " + ip + "\r");
            try { input.Write(b, 0, b.Length); input.Flush(); } catch { }
        });
        sender.IsBackground = true;
        sender.Start();

        Thread killer = new Thread(delegate ()
        {
            WaitForSingleObject(pi.hProcess, (uint)(lifetimeSeconds * 1000));
            TerminateProcess(pi.hProcess, 0);
            ClosePseudoConsole(hPC);
        });
        killer.IsBackground = true;
        killer.Start();

        byte[] buf = new byte[8192];
        Decoder dec = Encoding.UTF8.GetDecoder();
        char[] chars = new char[8192];
        StringBuilder pending = new StringBuilder();
        while (true)
        {
            int n;
            try { n = output.Read(buf, 0, buf.Length); } catch { break; }
            if (n <= 0) break;
            int c = dec.GetChars(buf, 0, n, chars, 0);
            pending.Append(chars, 0, c);
            string text = Vt.Replace(pending.ToString(), "");
            pending.Length = 0;
            text = text.Replace("\r\n", "\n").Replace("\r", "");
            byte[] outBytes = Encoding.UTF8.GetBytes(text);
            log.Write(outBytes, 0, outBytes.Length);
            log.Flush();
        }
        TerminateProcess(pi.hProcess, 0);
        return 0;
    }
}
"@

[AbePty]::Run($Terminal, $Log, $Mode, $SessionIp, $LifetimeSeconds) | Out-Null
