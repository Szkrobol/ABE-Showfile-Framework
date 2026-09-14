
local ____modules = {}
local ____moduleCache = {}
local ____originalRequire = require
local function require(file, ...)
    if ____moduleCache[file] then
        return ____moduleCache[file].value
    end
    if ____modules[file] then
        local module = ____modules[file]
        local value = nil
        if (select("#", ...) > 0) then value = module(...) else value = module(file) end
        ____moduleCache[file] = { value = value }
        return value
    else
        if ____originalRequire then
            return ____originalRequire(file)
        else
            error("module '" .. file .. "' not found")
        end
    end
end
____modules = {
["lualib_bundle"] = function(...) 
local function __TS__ArrayAt(self, relativeIndex)
    local absoluteIndex = relativeIndex < 0 and #self + relativeIndex or relativeIndex
    if absoluteIndex >= 0 and absoluteIndex < #self then
        return self[absoluteIndex + 1]
    end
    return nil
end

local function __TS__ArrayIsArray(value)
    return type(value) == "table" and (value[1] ~= nil or next(value) == nil)
end

local function __TS__ArrayConcat(self, ...)
    local items = {...}
    local result = {}
    local len = 0
    for i = 1, #self do
        len = len + 1
        result[len] = self[i]
    end
    for i = 1, #items do
        local item = items[i]
        if __TS__ArrayIsArray(item) then
            for j = 1, #item do
                len = len + 1
                result[len] = item[j]
            end
        else
            len = len + 1
            result[len] = item
        end
    end
    return result
end

local __TS__Symbol, Symbol
do
    local symbolMetatable = {__tostring = function(self)
        return ("Symbol(" .. (self.description or "")) .. ")"
    end}
    function __TS__Symbol(description)
        return setmetatable({description = description}, symbolMetatable)
    end
    Symbol = {
        asyncDispose = __TS__Symbol("Symbol.asyncDispose"),
        dispose = __TS__Symbol("Symbol.dispose"),
        iterator = __TS__Symbol("Symbol.iterator"),
        hasInstance = __TS__Symbol("Symbol.hasInstance"),
        species = __TS__Symbol("Symbol.species"),
        toStringTag = __TS__Symbol("Symbol.toStringTag")
    }
end

local function __TS__ArrayEntries(array)
    local key = 0
    return {
        [Symbol.iterator] = function(self)
            return self
        end,
        next = function(self)
            local result = {done = array[key + 1] == nil, value = {key, array[key + 1]}}
            key = key + 1
            return result
        end
    }
end

local function __TS__ArrayEvery(self, callbackfn, thisArg)
    for i = 1, #self do
        if not callbackfn(thisArg, self[i], i - 1, self) then
            return false
        end
    end
    return true
end

local function __TS__ArrayFill(self, value, start, ____end)
    local relativeStart = start or 0
    local relativeEnd = ____end or #self
    if relativeStart < 0 then
        relativeStart = relativeStart + #self
    end
    if relativeEnd < 0 then
        relativeEnd = relativeEnd + #self
    end
    do
        local i = relativeStart
        while i < relativeEnd do
            self[i + 1] = value
            i = i + 1
        end
    end
    return self
end

local function __TS__ArrayFilter(self, callbackfn, thisArg)
    local result = {}
    local len = 0
    for i = 1, #self do
        if callbackfn(thisArg, self[i], i - 1, self) then
            len = len + 1
            result[len] = self[i]
        end
    end
    return result
end

local function __TS__ArrayForEach(arr, callbackFn)
	do
		local i = 0
		local arrLength = #arr
		while i < arrLength do
			if arr[i + 1] then
				callbackFn(_G, arr[i + 1], i, arr)
			else
				arrLength = arrLength + 1
			end
			i = i + 1
		end
	end
end

local function __TS__ArrayFind(self, predicate, thisArg)
    for i = 1, #self do
        local elem = self[i]
        if predicate(thisArg, elem, i - 1, self) then
            return elem
        end
    end
    return nil
end

local function __TS__ArrayFindIndex(self, callbackFn, thisArg)
    for i = 1, #self do
        if callbackFn(thisArg, self[i], i - 1, self) then
            return i - 1
        end
    end
    return -1
end

local __TS__Iterator
do
    local function iteratorGeneratorStep(self)
        local co = self.____coroutine
        local status, value = coroutine.resume(co)
        if not status then
            error(value, 0)
        end
        if coroutine.status(co) == "dead" then
            return
        end
        return true, value
    end
    local function iteratorIteratorStep(self)
        local result = self:next()
        if result.done then
            return
        end
        return true, result.value
    end
    local function iteratorStringStep(self, index)
        index = index + 1
        if index > #self then
            return
        end
        return index, string.sub(self, index, index)
    end
    function __TS__Iterator(iterable)
        if type(iterable) == "string" then
            return iteratorStringStep, iterable, 0
        elseif iterable.____coroutine ~= nil then
            return iteratorGeneratorStep, iterable
        elseif iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            return iteratorIteratorStep, iterator
        else
            return ipairs(iterable)
        end
    end
end

local __TS__ArrayFrom
do
    local function arrayLikeStep(self, index)
        index = index + 1
        if index > self.length then
            return
        end
        return index, self[index]
    end
    local function arrayLikeIterator(arr)
        if type(arr.length) == "number" then
            return arrayLikeStep, arr, 0
        end
        return __TS__Iterator(arr)
    end
    function __TS__ArrayFrom(arrayLike, mapFn, thisArg)
        local result = {}
        if mapFn == nil then
            for ____, v in arrayLikeIterator(arrayLike) do
                result[#result + 1] = v
            end
        else
            local i = 0
            for ____, v in arrayLikeIterator(arrayLike) do
                local ____mapFn_3 = mapFn
                local ____thisArg_1 = thisArg
                local ____v_2 = v
                local ____i_0 = i
                i = ____i_0 + 1
                result[#result + 1] = ____mapFn_3(____thisArg_1, ____v_2, ____i_0)
            end
        end
        return result
    end
end

local function __TS__ArrayIncludes(self, searchElement, fromIndex)
    if fromIndex == nil then
        fromIndex = 0
    end
    local len = #self
    local k = fromIndex
    if fromIndex < 0 then
        k = len + fromIndex
    end
    if k < 0 then
        k = 0
    end
    for i = k + 1, len do
        if self[i] == searchElement then
            return true
        end
    end
    return false
end

local function __TS__ArrayIndexOf(self, searchElement, fromIndex)
    if fromIndex == nil then
        fromIndex = 0
    end
    local len = #self
    if len == 0 then
        return -1
    end
    if fromIndex >= len then
        return -1
    end
    if fromIndex < 0 then
        fromIndex = len + fromIndex
        if fromIndex < 0 then
            fromIndex = 0
        end
    end
    for i = fromIndex + 1, len do
        if self[i] == searchElement then
            return i - 1
        end
    end
    return -1
end

local function __TS__ArrayJoin(self, separator)
    if separator == nil then
        separator = ","
    end
    local parts = {}
    for i = 1, #self do
        parts[i] = tostring(self[i])
    end
    return table.concat(parts, separator)
end

local function __TS__ArrayMap(self, callbackfn, thisArg)
    local result = {}
    for i = 1, #self do
        result[i] = callbackfn(thisArg, self[i], i - 1, self)
    end
    return result
end

local function __TS__ArrayPush(self, ...)
    local items = {...}
    local len = #self
    for i = 1, #items do
        len = len + 1
        self[len] = items[i]
    end
    return len
end

local function __TS__ArrayPushArray(self, items)
    local len = #self
    for i = 1, #items do
        len = len + 1
        self[len] = items[i]
    end
    return len
end

local function __TS__CountVarargs(...)
    return select("#", ...)
end

local function __TS__ArrayReduce(self, callbackFn, ...)
    local len = #self
    local k = 0
    local accumulator = nil
    if __TS__CountVarargs(...) ~= 0 then
        accumulator = ...
    elseif len > 0 then
        accumulator = self[1]
        k = 1
    else
        error("Reduce of empty array with no initial value", 0)
    end
    for i = k + 1, len do
        accumulator = callbackFn(
            nil,
            accumulator,
            self[i],
            i - 1,
            self
        )
    end
    return accumulator
end

local function __TS__ArrayReduceRight(self, callbackFn, ...)
    local len = #self
    local k = len - 1
    local accumulator = nil
    if __TS__CountVarargs(...) ~= 0 then
        accumulator = ...
    elseif len > 0 then
        accumulator = self[k + 1]
        k = k - 1
    else
        error("Reduce of empty array with no initial value", 0)
    end
    for i = k + 1, 1, -1 do
        accumulator = callbackFn(
            nil,
            accumulator,
            self[i],
            i - 1,
            self
        )
    end
    return accumulator
end

local function __TS__ArrayReverse(self)
    local i = 1
    local j = #self
    while i < j do
        local temp = self[j]
        self[j] = self[i]
        self[i] = temp
        i = i + 1
        j = j - 1
    end
    return self
end

local function __TS__ArrayUnshift(self, ...)
    local items = {...}
    local numItemsToInsert = #items
    if numItemsToInsert == 0 then
        return #self
    end
    for i = #self, 1, -1 do
        self[i + numItemsToInsert] = self[i]
    end
    for i = 1, numItemsToInsert do
        self[i] = items[i]
    end
    return #self
end

local function __TS__ArraySort(self, compareFn)
    if compareFn ~= nil then
        table.sort(
            self,
            function(a, b) return compareFn(nil, a, b) < 0 end
        )
    else
        table.sort(self)
    end
    return self
end

local function __TS__ArraySlice(self, first, last)
    local len = #self
    first = first or 0
    if first < 0 then
        first = len + first
        if first < 0 then
            first = 0
        end
    else
        if first > len then
            first = len
        end
    end
    last = last or len
    if last < 0 then
        last = len + last
        if last < 0 then
            last = 0
        end
    else
        if last > len then
            last = len
        end
    end
    local out = {}
    first = first + 1
    last = last + 1
    local n = 1
    while first < last do
        out[n] = self[first]
        first = first + 1
        n = n + 1
    end
    return out
end

local function __TS__ArraySome(self, callbackfn, thisArg)
    for i = 1, #self do
        if callbackfn(thisArg, self[i], i - 1, self) then
            return true
        end
    end
    return false
end

local function __TS__ArraySplice(self, ...)
    local args = {...}
    local len = #self
    local actualArgumentCount = __TS__CountVarargs(...)
    local start = args[1]
    local deleteCount = args[2]
    if start < 0 then
        start = len + start
        if start < 0 then
            start = 0
        end
    elseif start > len then
        start = len
    end
    local itemCount = actualArgumentCount - 2
    if itemCount < 0 then
        itemCount = 0
    end
    local actualDeleteCount
    if actualArgumentCount == 0 then
        actualDeleteCount = 0
    elseif actualArgumentCount == 1 then
        actualDeleteCount = len - start
    else
        actualDeleteCount = deleteCount or 0
        if actualDeleteCount < 0 then
            actualDeleteCount = 0
        end
        if actualDeleteCount > len - start then
            actualDeleteCount = len - start
        end
    end
    local out = {}
    for k = 1, actualDeleteCount do
        local from = start + k
        if self[from] ~= nil then
            out[k] = self[from]
        end
    end
    if itemCount < actualDeleteCount then
        for k = start + 1, len - actualDeleteCount do
            local from = k + actualDeleteCount
            local to = k + itemCount
            if self[from] then
                self[to] = self[from]
            else
                self[to] = nil
            end
        end
        for k = len - actualDeleteCount + itemCount + 1, len do
            self[k] = nil
        end
    elseif itemCount > actualDeleteCount then
        for k = len - actualDeleteCount, start + 1, -1 do
            local from = k + actualDeleteCount
            local to = k + itemCount
            if self[from] then
                self[to] = self[from]
            else
                self[to] = nil
            end
        end
    end
    local j = start + 1
    for i = 3, actualArgumentCount do
        self[j] = args[i]
        j = j + 1
    end
    for k = #self, len - actualDeleteCount + itemCount + 1, -1 do
        self[k] = nil
    end
    return out
end

local function __TS__ArrayToObject(self)
    local object = {}
    for i = 1, #self do
        object[i - 1] = self[i]
    end
    return object
end

local function __TS__ArrayFlat(self, depth)
    if depth == nil then
        depth = 1
    end
    local result = {}
    local len = 0
    for i = 1, #self do
        local value = self[i]
        if depth > 0 and __TS__ArrayIsArray(value) then
            local toAdd
            if depth == 1 then
                toAdd = value
            else
                toAdd = __TS__ArrayFlat(value, depth - 1)
            end
            for j = 1, #toAdd do
                local val = toAdd[j]
                len = len + 1
                result[len] = val
            end
        else
            len = len + 1
            result[len] = value
        end
    end
    return result
end

local function __TS__ArrayFlatMap(self, callback, thisArg)
    local result = {}
    local len = 0
    for i = 1, #self do
        local value = callback(thisArg, self[i], i - 1, self)
        if __TS__ArrayIsArray(value) then
            for j = 1, #value do
                len = len + 1
                result[len] = value[j]
            end
        else
            len = len + 1
            result[len] = value
        end
    end
    return result
end

local function __TS__ArraySetLength(self, length)
    if length < 0 or length ~= length or length == math.huge or math.floor(length) ~= length then
        error(
            "invalid array length: " .. tostring(length),
            0
        )
    end
    for i = length + 1, #self do
        self[i] = nil
    end
    return length
end

local __TS__Unpack = table.unpack or unpack

local function __TS__ArrayToReversed(self)
    local copy = {__TS__Unpack(self)}
    __TS__ArrayReverse(copy)
    return copy
end

local function __TS__ArrayToSorted(self, compareFn)
    local copy = {__TS__Unpack(self)}
    __TS__ArraySort(copy, compareFn)
    return copy
end

local function __TS__ArrayToSpliced(self, start, deleteCount, ...)
    local copy = {__TS__Unpack(self)}
    __TS__ArraySplice(copy, start, deleteCount, ...)
    return copy
end

local function __TS__ArrayWith(self, index, value)
    local copy = {__TS__Unpack(self)}
    copy[index + 1] = value
    return copy
end

local function __TS__New(target, ...)
    local instance = setmetatable({}, target.prototype)
    instance:____constructor(...)
    return instance
end

local function __TS__InstanceOf(obj, classTbl)
    if type(classTbl) ~= "table" then
        error("Right-hand side of 'instanceof' is not an object", 0)
    end
    if classTbl[Symbol.hasInstance] ~= nil then
        return not not classTbl[Symbol.hasInstance](classTbl, obj)
    end
    if type(obj) == "table" then
        local luaClass = obj.constructor
        while luaClass ~= nil do
            if luaClass == classTbl then
                return true
            end
            luaClass = luaClass.____super
        end
    end
    return false
end

local function __TS__Class(self)
    local c = {prototype = {}}
    c.prototype.__index = c.prototype
    c.prototype.constructor = c
    return c
end

local __TS__Promise
do
    local function makeDeferredPromiseFactory()
        local resolve
        local reject
        local function executor(____, res, rej)
            resolve = res
            reject = rej
        end
        return function()
            local promise = __TS__New(__TS__Promise, executor)
            return promise, resolve, reject
        end
    end
    local makeDeferredPromise = makeDeferredPromiseFactory()
    local function isPromiseLike(value)
        return __TS__InstanceOf(value, __TS__Promise)
    end
    local function doNothing(self)
    end
    local ____pcall = _G.pcall
    __TS__Promise = __TS__Class()
    __TS__Promise.name = "__TS__Promise"
    function __TS__Promise.prototype.____constructor(self, executor)
        self.state = 0
        self.fulfilledCallbacks = {}
        self.rejectedCallbacks = {}
        local success, ____error = ____pcall(
            executor,
            nil,
            function(____, v) return self:resolve(v) end,
            function(____, err) return self:reject(err) end
        )
        if not success then
            self:reject(____error)
        end
    end
    function __TS__Promise.resolve(value)
        if __TS__InstanceOf(value, __TS__Promise) then
            return value
        end
        local promise = __TS__New(__TS__Promise, doNothing)
        promise.state = 1
        promise.value = value
        return promise
    end
    function __TS__Promise.reject(reason)
        local promise = __TS__New(__TS__Promise, doNothing)
        promise.state = 2
        promise.rejectionReason = reason
        return promise
    end
    __TS__Promise.prototype["then"] = function(self, onFulfilled, onRejected)
        local promise, resolve, reject = makeDeferredPromise()
        self:addCallbacks(
            onFulfilled and self:createPromiseResolvingCallback(onFulfilled, resolve, reject) or resolve,
            onRejected and self:createPromiseResolvingCallback(onRejected, resolve, reject) or reject
        )
        return promise
    end
    function __TS__Promise.prototype.addCallbacks(self, fulfilledCallback, rejectedCallback)
        if self.state == 1 then
            return fulfilledCallback(nil, self.value)
        end
        if self.state == 2 then
            return rejectedCallback(nil, self.rejectionReason)
        end
        local ____self_fulfilledCallbacks_0 = self.fulfilledCallbacks
        ____self_fulfilledCallbacks_0[#____self_fulfilledCallbacks_0 + 1] = fulfilledCallback
        local ____self_rejectedCallbacks_1 = self.rejectedCallbacks
        ____self_rejectedCallbacks_1[#____self_rejectedCallbacks_1 + 1] = rejectedCallback
    end
    function __TS__Promise.prototype.catch(self, onRejected)
        return self["then"](self, nil, onRejected)
    end
    function __TS__Promise.prototype.finally(self, onFinally)
        if type(onFinally) ~= "function" then
            return self["then"](self, onFinally, onFinally)
        end
        return self["then"](
            self,
            function(____, x)
                local ____self_2 = __TS__New(
                    __TS__Promise,
                    function(____, resolve) return resolve(
                        nil,
                        onFinally(nil)
                    ) end
                )
                return ____self_2["then"](
                    ____self_2,
                    function() return x end
                )
            end,
            function(____, e)
                local ____self_3 = __TS__New(
                    __TS__Promise,
                    function(____, resolve) return resolve(
                        nil,
                        onFinally(nil)
                    ) end
                )
                return ____self_3["then"](
                    ____self_3,
                    function()
                        error(e, 0)
                    end
                )
            end
        )
    end
    function __TS__Promise.prototype.resolve(self, value)
        if isPromiseLike(value) then
            return value:addCallbacks(
                function(____, v) return self:resolve(v) end,
                function(____, err) return self:reject(err) end
            )
        end
        if self.state == 0 then
            self.state = 1
            self.value = value
            return self:invokeCallbacks(self.fulfilledCallbacks, value)
        end
    end
    function __TS__Promise.prototype.reject(self, reason)
        if self.state == 0 then
            self.state = 2
            self.rejectionReason = reason
            return self:invokeCallbacks(self.rejectedCallbacks, reason)
        end
    end
    function __TS__Promise.prototype.invokeCallbacks(self, callbacks, value)
        local callbacksLength = #callbacks
        if callbacksLength ~= 0 then
            for i = 1, callbacksLength - 1 do
                callbacks[i](callbacks, value)
            end
            return callbacks[callbacksLength](callbacks, value)
        end
    end
    function __TS__Promise.prototype.createPromiseResolvingCallback(self, f, resolve, reject)
        return function(____, value)
            local success, resultOrError = ____pcall(f, nil, value)
            if not success then
                return reject(nil, resultOrError)
            end
            return self:handleCallbackValue(resultOrError, resolve, reject)
        end
    end
    function __TS__Promise.prototype.handleCallbackValue(self, value, resolve, reject)
        if isPromiseLike(value) then
            local nextpromise = value
            if nextpromise.state == 1 then
                return resolve(nil, nextpromise.value)
            elseif nextpromise.state == 2 then
                return reject(nil, nextpromise.rejectionReason)
            else
                return nextpromise:addCallbacks(resolve, reject)
            end
        else
            return resolve(nil, value)
        end
    end
end

local __TS__AsyncAwaiter, __TS__Await
do
    local ____coroutine = _G.coroutine or ({})
    local cocreate = ____coroutine.create
    local coresume = ____coroutine.resume
    local costatus = ____coroutine.status
    local coyield = ____coroutine.yield
    function __TS__AsyncAwaiter(generator)
        return __TS__New(
            __TS__Promise,
            function(____, resolve, reject)
                local fulfilled, step, resolved, asyncCoroutine
                function fulfilled(self, value)
                    local success, resultOrError = coresume(asyncCoroutine, value)
                    if success then
                        return step(resultOrError)
                    end
                    return reject(nil, resultOrError)
                end
                function step(result)
                    if resolved then
                        return
                    end
                    if costatus(asyncCoroutine) == "dead" then
                        return resolve(nil, result)
                    end
                    return __TS__Promise.resolve(result):addCallbacks(fulfilled, reject)
                end
                resolved = false
                asyncCoroutine = cocreate(generator)
                local success, resultOrError = coresume(
                    asyncCoroutine,
                    function(____, v)
                        resolved = true
                        return __TS__Promise.resolve(v):addCallbacks(resolve, reject)
                    end
                )
                if success then
                    return step(resultOrError)
                else
                    return reject(nil, resultOrError)
                end
            end
        )
    end
    function __TS__Await(thing)
        return coyield(thing)
    end
end

local function __TS__ClassExtends(target, base)
    target.____super = base
    local staticMetatable = setmetatable({__index = base}, base)
    setmetatable(target, staticMetatable)
    local baseMetatable = getmetatable(base)
    if baseMetatable then
        if type(baseMetatable.__index) == "function" then
            staticMetatable.__index = baseMetatable.__index
        end
        if type(baseMetatable.__newindex) == "function" then
            staticMetatable.__newindex = baseMetatable.__newindex
        end
    end
    setmetatable(target.prototype, base.prototype)
    if type(base.prototype.__index) == "function" then
        target.prototype.__index = base.prototype.__index
    end
    if type(base.prototype.__newindex) == "function" then
        target.prototype.__newindex = base.prototype.__newindex
    end
    if type(base.prototype.__tostring) == "function" then
        target.prototype.__tostring = base.prototype.__tostring
    end
end

local function __TS__CloneDescriptor(____bindingPattern0)
    local value
    local writable
    local set
    local get
    local configurable
    local enumerable
    enumerable = ____bindingPattern0.enumerable
    configurable = ____bindingPattern0.configurable
    get = ____bindingPattern0.get
    set = ____bindingPattern0.set
    writable = ____bindingPattern0.writable
    value = ____bindingPattern0.value
    local descriptor = {enumerable = enumerable == true, configurable = configurable == true}
    local hasGetterOrSetter = get ~= nil or set ~= nil
    local hasValueOrWritableAttribute = writable ~= nil or value ~= nil
    if hasGetterOrSetter and hasValueOrWritableAttribute then
        error("Invalid property descriptor. Cannot both specify accessors and a value or writable attribute.", 0)
    end
    if get or set then
        descriptor.get = get
        descriptor.set = set
    else
        descriptor.value = value
        descriptor.writable = writable == true
    end
    return descriptor
end

local function __TS__Decorate(self, originalValue, decorators, context)
    local result = originalValue
    do
        local i = #decorators
        while i >= 0 do
            local decorator = decorators[i + 1]
            if decorator ~= nil then
                local ____decorator_result_0 = decorator(self, result, context)
                if ____decorator_result_0 == nil then
                    ____decorator_result_0 = result
                end
                result = ____decorator_result_0
            end
            i = i - 1
        end
    end
    return result
end

local function __TS__ObjectAssign(target, ...)
    local sources = {...}
    for i = 1, #sources do
        local source = sources[i]
        if type(source) == "table" then
            for key in pairs(source) do
                target[key] = source[key]
            end
        end
    end
    return target
end

local function __TS__ObjectGetOwnPropertyDescriptor(object, key)
    local metatable = getmetatable(object)
    if not metatable then
        return
    end
    if not rawget(metatable, "_descriptors") then
        return
    end
    return rawget(metatable, "_descriptors")[key]
end

local __TS__DescriptorGet
do
    local getmetatable = _G.getmetatable
    local ____rawget = _G.rawget
    function __TS__DescriptorGet(self, metatable, key)
        while metatable do
            local rawResult = ____rawget(metatable, key)
            if rawResult ~= nil then
                return rawResult
            end
            local descriptors = ____rawget(metatable, "_descriptors")
            if descriptors then
                local descriptor = descriptors[key]
                if descriptor ~= nil then
                    if descriptor.get then
                        return descriptor.get(self)
                    end
                    return descriptor.value
                end
            end
            metatable = getmetatable(metatable)
        end
    end
end

local __TS__DescriptorSet
do
    local getmetatable = _G.getmetatable
    local ____rawget = _G.rawget
    local rawset = _G.rawset
    function __TS__DescriptorSet(self, metatable, key, value)
        while metatable do
            local descriptors = ____rawget(metatable, "_descriptors")
            if descriptors then
                local descriptor = descriptors[key]
                if descriptor ~= nil then
                    if descriptor.set then
                        descriptor.set(self, value)
                    else
                        if descriptor.writable == false then
                            error(
                                ((("Cannot assign to read only property '" .. key) .. "' of object '") .. tostring(self)) .. "'",
                                0
                            )
                        end
                        descriptor.value = value
                    end
                    return
                end
            end
            metatable = getmetatable(metatable)
        end
        rawset(self, key, value)
    end
end

local __TS__SetDescriptor
do
    local getmetatable = _G.getmetatable
    local function descriptorIndex(self, key)
        return __TS__DescriptorGet(
            self,
            getmetatable(self),
            key
        )
    end
    local function descriptorNewIndex(self, key, value)
        return __TS__DescriptorSet(
            self,
            getmetatable(self),
            key,
            value
        )
    end
    function __TS__SetDescriptor(target, key, desc, isPrototype)
        if isPrototype == nil then
            isPrototype = false
        end
        local ____isPrototype_0
        if isPrototype then
            ____isPrototype_0 = target
        else
            ____isPrototype_0 = getmetatable(target)
        end
        local metatable = ____isPrototype_0
        if not metatable then
            metatable = {}
            setmetatable(target, metatable)
        end
        if not isPrototype and not rawget(metatable, "_isOwnDescriptorMetatable") then
            local instanceMetatable = {}
            instanceMetatable._isOwnDescriptorMetatable = true
            setmetatable(instanceMetatable, metatable)
            setmetatable(target, instanceMetatable)
            metatable = instanceMetatable
        end
        local value = rawget(target, key)
        if value ~= nil then
            rawset(target, key, nil)
        end
        if not rawget(metatable, "_descriptors") then
            metatable._descriptors = {}
        end
        metatable._descriptors[key] = __TS__CloneDescriptor(desc)
        metatable.__index = descriptorIndex
        metatable.__newindex = descriptorNewIndex
    end
end

local function __TS__DecorateLegacy(decorators, target, key, desc)
    local result = target
    do
        local i = #decorators
        while i >= 0 do
            local decorator = decorators[i + 1]
            if decorator ~= nil then
                local oldResult = result
                if key == nil then
                    result = decorator(nil, result)
                elseif desc == true then
                    local value = rawget(target, key)
                    local descriptor = __TS__ObjectGetOwnPropertyDescriptor(target, key) or ({configurable = true, writable = true, value = value})
                    local desc = decorator(nil, target, key, descriptor) or descriptor
                    local isSimpleValue = desc.configurable == true and desc.writable == true and not desc.get and not desc.set
                    if isSimpleValue then
                        rawset(target, key, desc.value)
                    else
                        __TS__SetDescriptor(
                            target,
                            key,
                            __TS__ObjectAssign({}, descriptor, desc)
                        )
                    end
                elseif desc == false then
                    result = decorator(nil, target, key, desc)
                else
                    result = decorator(nil, target, key)
                end
                result = result or oldResult
            end
            i = i - 1
        end
    end
    return result
end

local function __TS__DecorateParam(paramIndex, decorator)
    return function(____, target, key) return decorator(nil, target, key, paramIndex) end
end

local function __TS__StringIncludes(self, searchString, position)
    if not position then
        position = 1
    else
        position = position + 1
    end
    local index = string.find(self, searchString, position, true)
    return index ~= nil
end

local Error, RangeError, ReferenceError, SyntaxError, TypeError, URIError
do
    local function getErrorStack(self, constructor)
        if debug == nil then
            return nil
        end
        local level = 1
        while true do
            local info = debug.getinfo(level, "f")
            level = level + 1
            if not info then
                level = 1
                break
            elseif info.func == constructor then
                break
            end
        end
        if __TS__StringIncludes(_VERSION, "Lua 5.0") then
            return debug.traceback(("[Level " .. tostring(level)) .. "]")
        elseif _VERSION == "Lua 5.1" then
            return string.sub(
                debug.traceback("", level),
                2
            )
        else
            return debug.traceback(nil, level)
        end
    end
    local function wrapErrorToString(self, getDescription)
        return function(self)
            local description = getDescription(self)
            local caller = debug.getinfo(3, "f")
            local isClassicLua = __TS__StringIncludes(_VERSION, "Lua 5.0")
            if isClassicLua or caller and caller.func ~= error then
                return description
            else
                return (description .. "\n") .. tostring(self.stack)
            end
        end
    end
    local function initErrorClass(self, Type, name)
        Type.name = name
        return setmetatable(
            Type,
            {__call = function(____, _self, message) return __TS__New(Type, message) end}
        )
    end
    local ____initErrorClass_1 = initErrorClass
    local ____class_0 = __TS__Class()
    ____class_0.name = ""
    function ____class_0.prototype.____constructor(self, message)
        if message == nil then
            message = ""
        end
        self.message = message
        self.name = "Error"
        self.stack = getErrorStack(nil, __TS__New)
        local metatable = getmetatable(self)
        if metatable and not metatable.__errorToStringPatched then
            metatable.__errorToStringPatched = true
            metatable.__tostring = wrapErrorToString(nil, metatable.__tostring)
        end
    end
    function ____class_0.prototype.__tostring(self)
        return self.message ~= "" and (self.name .. ": ") .. self.message or self.name
    end
    Error = ____initErrorClass_1(nil, ____class_0, "Error")
    local function createErrorClass(self, name)
        local ____initErrorClass_3 = initErrorClass
        local ____class_2 = __TS__Class()
        ____class_2.name = ____class_2.name
        __TS__ClassExtends(____class_2, Error)
        function ____class_2.prototype.____constructor(self, ...)
            ____class_2.____super.prototype.____constructor(self, ...)
            self.name = name
        end
        return ____initErrorClass_3(nil, ____class_2, name)
    end
    RangeError = createErrorClass(nil, "RangeError")
    ReferenceError = createErrorClass(nil, "ReferenceError")
    SyntaxError = createErrorClass(nil, "SyntaxError")
    TypeError = createErrorClass(nil, "TypeError")
    URIError = createErrorClass(nil, "URIError")
end

local function __TS__ObjectGetOwnPropertyDescriptors(object)
    local metatable = getmetatable(object)
    if not metatable then
        return {}
    end
    return rawget(metatable, "_descriptors") or ({})
end

local function __TS__Delete(target, key)
    local descriptors = __TS__ObjectGetOwnPropertyDescriptors(target)
    local descriptor = descriptors[key]
    if descriptor then
        if not descriptor.configurable then
            error(
                __TS__New(
                    TypeError,
                    ((("Cannot delete property " .. tostring(key)) .. " of ") .. tostring(target)) .. "."
                ),
                0
            )
        end
        descriptors[key] = nil
        return true
    end
    target[key] = nil
    return true
end

local function __TS__StringAccess(self, index)
    if index >= 0 and index < #self then
        return string.sub(self, index + 1, index + 1)
    end
end

local function __TS__DelegatedYield(iterable)
    if type(iterable) == "string" then
        for index = 0, #iterable - 1 do
            coroutine.yield(__TS__StringAccess(iterable, index))
        end
    elseif iterable.____coroutine ~= nil then
        local co = iterable.____coroutine
        while true do
            local status, value = coroutine.resume(co)
            if not status then
                error(value, 0)
            end
            if coroutine.status(co) == "dead" then
                return value
            else
                coroutine.yield(value)
            end
        end
    elseif iterable[Symbol.iterator] then
        local iterator = iterable[Symbol.iterator](iterable)
        while true do
            local result = iterator:next()
            if result.done then
                return result.value
            else
                coroutine.yield(result.value)
            end
        end
    else
        for ____, value in ipairs(iterable) do
            coroutine.yield(value)
        end
    end
end

local function __TS__FunctionBind(fn, ...)
    local boundArgs = {...}
    return function(____, ...)
        local args = {...}
        __TS__ArrayUnshift(
            args,
            __TS__Unpack(boundArgs)
        )
        return fn(__TS__Unpack(args))
    end
end

local __TS__Generator
do
    local function generatorIterator(self)
        return self
    end
    local function generatorNext(self, ...)
        local co = self.____coroutine
        if coroutine.status(co) == "dead" then
            return {done = true}
        end
        local status, value = coroutine.resume(co, ...)
        if not status then
            error(value, 0)
        end
        return {
            value = value,
            done = coroutine.status(co) == "dead"
        }
    end
    function __TS__Generator(fn)
        return function(...)
            local args = {...}
            local argsLength = __TS__CountVarargs(...)
            return {
                ____coroutine = coroutine.create(function() return fn(__TS__Unpack(args, 1, argsLength)) end),
                [Symbol.iterator] = generatorIterator,
                next = generatorNext
            }
        end
    end
end

local function __TS__InstanceOfObject(value)
    local valueType = type(value)
    return valueType == "table" or valueType == "function"
end

local function __TS__LuaIteratorSpread(self, state, firstKey)
    local results = {}
    local key, value = self(state, firstKey)
    while key do
        results[#results + 1] = {key, value}
        key, value = self(state, key)
    end
    return __TS__Unpack(results)
end

local Map
do
    Map = __TS__Class()
    Map.name = "Map"
    function Map.prototype.____constructor(self, entries)
        self[Symbol.toStringTag] = "Map"
        self.items = {}
        self.size = 0
        self.nextKey = {}
        self.previousKey = {}
        if entries == nil then
            return
        end
        local iterable = entries
        if iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            while true do
                local result = iterator:next()
                if result.done then
                    break
                end
                local value = result.value
                self:set(value[1], value[2])
            end
        else
            local array = entries
            for ____, kvp in ipairs(array) do
                self:set(kvp[1], kvp[2])
            end
        end
    end
    function Map.prototype.clear(self)
        self.items = {}
        self.nextKey = {}
        self.previousKey = {}
        self.firstKey = nil
        self.lastKey = nil
        self.size = 0
    end
    function Map.prototype.delete(self, key)
        local contains = self:has(key)
        if contains then
            self.size = self.size - 1
            local next = self.nextKey[key]
            local previous = self.previousKey[key]
            if next ~= nil and previous ~= nil then
                self.nextKey[previous] = next
                self.previousKey[next] = previous
            elseif next ~= nil then
                self.firstKey = next
                self.previousKey[next] = nil
            elseif previous ~= nil then
                self.lastKey = previous
                self.nextKey[previous] = nil
            else
                self.firstKey = nil
                self.lastKey = nil
            end
            self.nextKey[key] = nil
            self.previousKey[key] = nil
        end
        self.items[key] = nil
        return contains
    end
    function Map.prototype.forEach(self, callback)
        for ____, key in __TS__Iterator(self:keys()) do
            callback(nil, self.items[key], key, self)
        end
    end
    function Map.prototype.get(self, key)
        return self.items[key]
    end
    function Map.prototype.has(self, key)
        return self.nextKey[key] ~= nil or self.lastKey == key
    end
    function Map.prototype.set(self, key, value)
        local isNewValue = not self:has(key)
        if isNewValue then
            self.size = self.size + 1
        end
        self.items[key] = value
        if self.firstKey == nil then
            self.firstKey = key
            self.lastKey = key
        elseif isNewValue then
            self.nextKey[self.lastKey] = key
            self.previousKey[key] = self.lastKey
            self.lastKey = key
        end
        return self
    end
    Map.prototype[Symbol.iterator] = function(self)
        return self:entries()
    end
    function Map.prototype.entries(self)
        local function getFirstKey()
            return self.firstKey
        end
        local items = self.items
        local nextKey = self.nextKey
        local key
        local started = false
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                if not started then
                    started = true
                    key = getFirstKey(nil)
                else
                    key = nextKey[key]
                end
                return {done = not key, value = {key, items[key]}}
            end
        }
    end
    function Map.prototype.keys(self)
        local function getFirstKey()
            return self.firstKey
        end
        local nextKey = self.nextKey
        local key
        local started = false
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                if not started then
                    started = true
                    key = getFirstKey(nil)
                else
                    key = nextKey[key]
                end
                return {done = not key, value = key}
            end
        }
    end
    function Map.prototype.values(self)
        local function getFirstKey()
            return self.firstKey
        end
        local items = self.items
        local nextKey = self.nextKey
        local key
        local started = false
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                if not started then
                    started = true
                    key = getFirstKey(nil)
                else
                    key = nextKey[key]
                end
                return {done = not key, value = items[key]}
            end
        }
    end
    Map[Symbol.species] = Map
end

local function __TS__MapGroupBy(items, keySelector)
    local result = __TS__New(Map)
    local i = 0
    for ____, item in __TS__Iterator(items) do
        local key = keySelector(nil, item, i)
        if result:has(key) then
            local ____temp_0 = result:get(key)
            ____temp_0[#____temp_0 + 1] = item
        else
            result:set(key, {item})
        end
        i = i + 1
    end
    return result
end

local __TS__Match = string.match

local __TS__MathAtan2 = math.atan2 or math.atan

local __TS__MathModf = math.modf

local function __TS__NumberIsNaN(value)
    return value ~= value
end

local function __TS__MathSign(val)
    if __TS__NumberIsNaN(val) or val == 0 then
        return val
    end
    if val < 0 then
        return -1
    end
    return 1
end

local function __TS__NumberIsFinite(value)
    return type(value) == "number" and value == value and value ~= math.huge and value ~= -math.huge
end

local function __TS__MathTrunc(val)
    if not __TS__NumberIsFinite(val) or val == 0 then
        return val
    end
    return val > 0 and math.floor(val) or math.ceil(val)
end

local function __TS__Number(value)
    local valueType = type(value)
    if valueType == "number" then
        return value
    elseif valueType == "string" then
        local numberValue = tonumber(value)
        if numberValue then
            return numberValue
        end
        if value == "Infinity" then
            return math.huge
        end
        if value == "-Infinity" then
            return -math.huge
        end
        local stringWithoutSpaces = string.gsub(value, "%s", "")
        if stringWithoutSpaces == "" then
            return 0
        end
        return 0 / 0
    elseif valueType == "boolean" then
        return value and 1 or 0
    else
        return 0 / 0
    end
end

local function __TS__NumberIsInteger(value)
    return __TS__NumberIsFinite(value) and math.floor(value) == value
end

local function __TS__StringSubstring(self, start, ____end)
    if ____end ~= ____end then
        ____end = 0
    end
    if ____end ~= nil and start > ____end then
        start, ____end = ____end, start
    end
    if start >= 0 then
        start = start + 1
    else
        start = 1
    end
    if ____end ~= nil and ____end < 0 then
        ____end = 0
    end
    return string.sub(self, start, ____end)
end

local __TS__ParseInt
do
    local parseIntBasePattern = "0123456789aAbBcCdDeEfFgGhHiIjJkKlLmMnNoOpPqQrRsStTvVwWxXyYzZ"
    function __TS__ParseInt(numberString, base)
        if base == nil then
            base = 10
            local hexMatch = __TS__Match(numberString, "^%s*-?0[xX]")
            if hexMatch ~= nil then
                base = 16
                numberString = (__TS__Match(hexMatch, "-")) and "-" .. __TS__StringSubstring(numberString, #hexMatch) or __TS__StringSubstring(numberString, #hexMatch)
            end
        end
        if base < 2 or base > 36 then
            return 0 / 0
        end
        local allowedDigits = base <= 10 and __TS__StringSubstring(parseIntBasePattern, 0, base) or __TS__StringSubstring(parseIntBasePattern, 0, 10 + 2 * (base - 10))
        local pattern = ("^%s*(-?[" .. allowedDigits) .. "]*)"
        local number = tonumber((__TS__Match(numberString, pattern)), base)
        if number == nil then
            return 0 / 0
        end
        if number >= 0 then
            return math.floor(number)
        else
            return math.ceil(number)
        end
    end
end

local function __TS__ParseFloat(numberString)
    local infinityMatch = __TS__Match(numberString, "^%s*(-?Infinity)")
    if infinityMatch ~= nil then
        return __TS__StringAccess(infinityMatch, 0) == "-" and -math.huge or math.huge
    end
    local number = tonumber((__TS__Match(numberString, "^%s*(-?%d+%.?%d*)")))
    return number or 0 / 0
end

local __TS__NumberToString
do
    local radixChars = "0123456789abcdefghijklmnopqrstuvwxyz"
    function __TS__NumberToString(self, radix)
        if radix == nil or radix == 10 or self == math.huge or self == -math.huge or self ~= self then
            return tostring(self)
        end
        radix = math.floor(radix)
        if radix < 2 or radix > 36 then
            error("toString() radix argument must be between 2 and 36", 0)
        end
        local integer, fraction = __TS__MathModf(math.abs(self))
        local result = ""
        if radix == 8 then
            result = string.format("%o", integer)
        elseif radix == 16 then
            result = string.format("%x", integer)
        else
            repeat
                do
                    result = __TS__StringAccess(radixChars, integer % radix) .. result
                    integer = math.floor(integer / radix)
                end
            until not (integer ~= 0)
        end
        if fraction ~= 0 then
            result = result .. "."
            local delta = 1e-16
            repeat
                do
                    fraction = fraction * radix
                    delta = delta * radix
                    local digit = math.floor(fraction)
                    result = result .. __TS__StringAccess(radixChars, digit)
                    fraction = fraction - digit
                end
            until not (fraction >= delta)
        end
        if self < 0 then
            result = "-" .. result
        end
        return result
    end
end

local function __TS__NumberToFixed(self, fractionDigits)
    if math.abs(self) >= 1e+21 or self ~= self then
        return tostring(self)
    end
    local f = math.floor(fractionDigits or 0)
    if f < 0 or f > 99 then
        error("toFixed() digits argument must be between 0 and 99", 0)
    end
    return string.format(
        ("%." .. tostring(f)) .. "f",
        self
    )
end

local function __TS__ObjectDefineProperty(target, key, desc)
    local luaKey = type(key) == "number" and key + 1 or key
    local value = rawget(target, luaKey)
    local hasGetterOrSetter = desc.get ~= nil or desc.set ~= nil
    local descriptor
    if hasGetterOrSetter then
        if value ~= nil then
            error(
                "Cannot redefine property: " .. tostring(key),
                0
            )
        end
        descriptor = desc
    else
        local valueExists = value ~= nil
        local ____desc_set_4 = desc.set
        local ____desc_get_5 = desc.get
        local ____desc_configurable_0 = desc.configurable
        if ____desc_configurable_0 == nil then
            ____desc_configurable_0 = valueExists
        end
        local ____desc_enumerable_1 = desc.enumerable
        if ____desc_enumerable_1 == nil then
            ____desc_enumerable_1 = valueExists
        end
        local ____desc_writable_2 = desc.writable
        if ____desc_writable_2 == nil then
            ____desc_writable_2 = valueExists
        end
        local ____temp_3
        if desc.value ~= nil then
            ____temp_3 = desc.value
        else
            ____temp_3 = value
        end
        descriptor = {
            set = ____desc_set_4,
            get = ____desc_get_5,
            configurable = ____desc_configurable_0,
            enumerable = ____desc_enumerable_1,
            writable = ____desc_writable_2,
            value = ____temp_3
        }
    end
    __TS__SetDescriptor(target, luaKey, descriptor)
    return target
end

local function __TS__ObjectEntries(obj)
    local result = {}
    local len = 0
    for key in pairs(obj) do
        len = len + 1
        result[len] = {key, obj[key]}
    end
    return result
end

local function __TS__ObjectFromEntries(entries)
    local obj = {}
    local iterable = entries
    if iterable[Symbol.iterator] then
        local iterator = iterable[Symbol.iterator](iterable)
        while true do
            local result = iterator:next()
            if result.done then
                break
            end
            local value = result.value
            obj[value[1]] = value[2]
        end
    else
        for ____, entry in ipairs(entries) do
            obj[entry[1]] = entry[2]
        end
    end
    return obj
end

local function __TS__ObjectGroupBy(items, keySelector)
    local result = {}
    local i = 0
    for ____, item in __TS__Iterator(items) do
        local key = keySelector(nil, item, i)
        if result[key] ~= nil then
            local ____result_key_0 = result[key]
            ____result_key_0[#____result_key_0 + 1] = item
        else
            result[key] = {item}
        end
        i = i + 1
    end
    return result
end

local function __TS__ObjectKeys(obj)
    local result = {}
    local len = 0
    for key in pairs(obj) do
        len = len + 1
        result[len] = key
    end
    return result
end

local function __TS__ObjectRest(target, usedProperties)
    local result = {}
    for property in pairs(target) do
        if not usedProperties[property] then
            result[property] = target[property]
        end
    end
    return result
end

local function __TS__ObjectValues(obj)
    local result = {}
    local len = 0
    for key in pairs(obj) do
        len = len + 1
        result[len] = obj[key]
    end
    return result
end

local function __TS__PromiseAll(iterable)
    local results = {}
    local toResolve = {}
    local numToResolve = 0
    local i = 0
    for ____, item in __TS__Iterator(iterable) do
        if __TS__InstanceOf(item, __TS__Promise) then
            if item.state == 1 then
                results[i + 1] = item.value
            elseif item.state == 2 then
                return __TS__Promise.reject(item.rejectionReason)
            else
                numToResolve = numToResolve + 1
                toResolve[i] = item
            end
        else
            results[i + 1] = item
        end
        i = i + 1
    end
    if numToResolve == 0 then
        return __TS__Promise.resolve(results)
    end
    return __TS__New(
        __TS__Promise,
        function(____, resolve, reject)
            for index, promise in pairs(toResolve) do
                promise["then"](
                    promise,
                    function(____, data)
                        results[index + 1] = data
                        numToResolve = numToResolve - 1
                        if numToResolve == 0 then
                            resolve(nil, results)
                        end
                    end,
                    function(____, reason)
                        reject(nil, reason)
                    end
                )
            end
        end
    )
end

local function __TS__PromiseAllSettled(iterable)
    local results = {}
    local toResolve = {}
    local numToResolve = 0
    local i = 0
    for ____, item in __TS__Iterator(iterable) do
        if __TS__InstanceOf(item, __TS__Promise) then
            if item.state == 1 then
                results[i + 1] = {status = "fulfilled", value = item.value}
            elseif item.state == 2 then
                results[i + 1] = {status = "rejected", reason = item.rejectionReason}
            else
                numToResolve = numToResolve + 1
                toResolve[i] = item
            end
        else
            results[i + 1] = {status = "fulfilled", value = item}
        end
        i = i + 1
    end
    if numToResolve == 0 then
        return __TS__Promise.resolve(results)
    end
    return __TS__New(
        __TS__Promise,
        function(____, resolve)
            for index, promise in pairs(toResolve) do
                promise["then"](
                    promise,
                    function(____, data)
                        results[index + 1] = {status = "fulfilled", value = data}
                        numToResolve = numToResolve - 1
                        if numToResolve == 0 then
                            resolve(nil, results)
                        end
                    end,
                    function(____, reason)
                        results[index + 1] = {status = "rejected", reason = reason}
                        numToResolve = numToResolve - 1
                        if numToResolve == 0 then
                            resolve(nil, results)
                        end
                    end
                )
            end
        end
    )
end

local function __TS__PromiseAny(iterable)
    local rejections = {}
    local pending = {}
    for ____, item in __TS__Iterator(iterable) do
        if __TS__InstanceOf(item, __TS__Promise) then
            if item.state == 1 then
                return __TS__Promise.resolve(item.value)
            elseif item.state == 2 then
                rejections[#rejections + 1] = item.rejectionReason
            else
                pending[#pending + 1] = item
            end
        else
            return __TS__Promise.resolve(item)
        end
    end
    if #pending == 0 then
        return __TS__Promise.reject("No promises to resolve with .any()")
    end
    local numResolved = 0
    return __TS__New(
        __TS__Promise,
        function(____, resolve, reject)
            for ____, promise in ipairs(pending) do
                promise["then"](
                    promise,
                    function(____, data)
                        resolve(nil, data)
                    end,
                    function(____, reason)
                        rejections[#rejections + 1] = reason
                        numResolved = numResolved + 1
                        if numResolved == #pending then
                            reject(nil, {name = "AggregateError", message = "All Promises rejected", errors = rejections})
                        end
                    end
                )
            end
        end
    )
end

local function __TS__PromiseRace(iterable)
    local pending = {}
    for ____, item in __TS__Iterator(iterable) do
        if __TS__InstanceOf(item, __TS__Promise) then
            if item.state == 1 then
                return __TS__Promise.resolve(item.value)
            elseif item.state == 2 then
                return __TS__Promise.reject(item.rejectionReason)
            else
                pending[#pending + 1] = item
            end
        else
            return __TS__Promise.resolve(item)
        end
    end
    return __TS__New(
        __TS__Promise,
        function(____, resolve, reject)
            for ____, promise in ipairs(pending) do
                promise["then"](
                    promise,
                    function(____, value) return resolve(nil, value) end,
                    function(____, reason) return reject(nil, reason) end
                )
            end
        end
    )
end

local Set
do
    Set = __TS__Class()
    Set.name = "Set"
    function Set.prototype.____constructor(self, values)
        self[Symbol.toStringTag] = "Set"
        self.size = 0
        self.nextKey = {}
        self.previousKey = {}
        if values == nil then
            return
        end
        local iterable = values
        if iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            while true do
                local result = iterator:next()
                if result.done then
                    break
                end
                self:add(result.value)
            end
        else
            local array = values
            for ____, value in ipairs(array) do
                self:add(value)
            end
        end
    end
    function Set.prototype.add(self, value)
        local isNewValue = not self:has(value)
        if isNewValue then
            self.size = self.size + 1
        end
        if self.firstKey == nil then
            self.firstKey = value
            self.lastKey = value
        elseif isNewValue then
            self.nextKey[self.lastKey] = value
            self.previousKey[value] = self.lastKey
            self.lastKey = value
        end
        return self
    end
    function Set.prototype.clear(self)
        self.nextKey = {}
        self.previousKey = {}
        self.firstKey = nil
        self.lastKey = nil
        self.size = 0
    end
    function Set.prototype.delete(self, value)
        local contains = self:has(value)
        if contains then
            self.size = self.size - 1
            local next = self.nextKey[value]
            local previous = self.previousKey[value]
            if next ~= nil and previous ~= nil then
                self.nextKey[previous] = next
                self.previousKey[next] = previous
            elseif next ~= nil then
                self.firstKey = next
                self.previousKey[next] = nil
            elseif previous ~= nil then
                self.lastKey = previous
                self.nextKey[previous] = nil
            else
                self.firstKey = nil
                self.lastKey = nil
            end
            self.nextKey[value] = nil
            self.previousKey[value] = nil
        end
        return contains
    end
    function Set.prototype.forEach(self, callback)
        for ____, key in __TS__Iterator(self:keys()) do
            callback(nil, key, key, self)
        end
    end
    function Set.prototype.has(self, value)
        return self.nextKey[value] ~= nil or self.lastKey == value
    end
    Set.prototype[Symbol.iterator] = function(self)
        return self:values()
    end
    function Set.prototype.entries(self)
        local function getFirstKey()
            return self.firstKey
        end
        local nextKey = self.nextKey
        local key
        local started = false
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                if not started then
                    started = true
                    key = getFirstKey(nil)
                else
                    key = nextKey[key]
                end
                return {done = not key, value = {key, key}}
            end
        }
    end
    function Set.prototype.keys(self)
        local function getFirstKey()
            return self.firstKey
        end
        local nextKey = self.nextKey
        local key
        local started = false
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                if not started then
                    started = true
                    key = getFirstKey(nil)
                else
                    key = nextKey[key]
                end
                return {done = not key, value = key}
            end
        }
    end
    function Set.prototype.values(self)
        local function getFirstKey()
            return self.firstKey
        end
        local nextKey = self.nextKey
        local key
        local started = false
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                if not started then
                    started = true
                    key = getFirstKey(nil)
                else
                    key = nextKey[key]
                end
                return {done = not key, value = key}
            end
        }
    end
    function Set.prototype.union(self, other)
        local result = __TS__New(Set, self)
        for ____, item in __TS__Iterator(other) do
            result:add(item)
        end
        return result
    end
    function Set.prototype.intersection(self, other)
        local result = __TS__New(Set)
        for ____, item in __TS__Iterator(self) do
            if other:has(item) then
                result:add(item)
            end
        end
        return result
    end
    function Set.prototype.difference(self, other)
        local result = __TS__New(Set, self)
        for ____, item in __TS__Iterator(other) do
            result:delete(item)
        end
        return result
    end
    function Set.prototype.symmetricDifference(self, other)
        local result = __TS__New(Set, self)
        for ____, item in __TS__Iterator(other) do
            if self:has(item) then
                result:delete(item)
            else
                result:add(item)
            end
        end
        return result
    end
    function Set.prototype.isSubsetOf(self, other)
        for ____, item in __TS__Iterator(self) do
            if not other:has(item) then
                return false
            end
        end
        return true
    end
    function Set.prototype.isSupersetOf(self, other)
        for ____, item in __TS__Iterator(other) do
            if not self:has(item) then
                return false
            end
        end
        return true
    end
    function Set.prototype.isDisjointFrom(self, other)
        for ____, item in __TS__Iterator(self) do
            if other:has(item) then
                return false
            end
        end
        return true
    end
    Set[Symbol.species] = Set
end

local function __TS__SparseArrayNew(...)
    local sparseArray = {...}
    sparseArray.sparseLength = __TS__CountVarargs(...)
    return sparseArray
end

local function __TS__SparseArrayPush(sparseArray, ...)
    local args = {...}
    local argsLen = __TS__CountVarargs(...)
    local listLen = sparseArray.sparseLength
    for i = 1, argsLen do
        sparseArray[listLen + i] = args[i]
    end
    sparseArray.sparseLength = listLen + argsLen
end

local function __TS__SparseArraySpread(sparseArray)
    local _unpack = unpack or table.unpack
    return _unpack(sparseArray, 1, sparseArray.sparseLength)
end

local WeakMap
do
    WeakMap = __TS__Class()
    WeakMap.name = "WeakMap"
    function WeakMap.prototype.____constructor(self, entries)
        self[Symbol.toStringTag] = "WeakMap"
        self.items = {}
        setmetatable(self.items, {__mode = "k"})
        if entries == nil then
            return
        end
        local iterable = entries
        if iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            while true do
                local result = iterator:next()
                if result.done then
                    break
                end
                local value = result.value
                self.items[value[1]] = value[2]
            end
        else
            for ____, kvp in ipairs(entries) do
                self.items[kvp[1]] = kvp[2]
            end
        end
    end
    function WeakMap.prototype.delete(self, key)
        local contains = self:has(key)
        self.items[key] = nil
        return contains
    end
    function WeakMap.prototype.get(self, key)
        return self.items[key]
    end
    function WeakMap.prototype.has(self, key)
        return self.items[key] ~= nil
    end
    function WeakMap.prototype.set(self, key, value)
        self.items[key] = value
        return self
    end
    WeakMap[Symbol.species] = WeakMap
end

local WeakSet
do
    WeakSet = __TS__Class()
    WeakSet.name = "WeakSet"
    function WeakSet.prototype.____constructor(self, values)
        self[Symbol.toStringTag] = "WeakSet"
        self.items = {}
        setmetatable(self.items, {__mode = "k"})
        if values == nil then
            return
        end
        local iterable = values
        if iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            while true do
                local result = iterator:next()
                if result.done then
                    break
                end
                self.items[result.value] = true
            end
        else
            for ____, value in ipairs(values) do
                self.items[value] = true
            end
        end
    end
    function WeakSet.prototype.add(self, value)
        self.items[value] = true
        return self
    end
    function WeakSet.prototype.delete(self, value)
        local contains = self:has(value)
        self.items[value] = nil
        return contains
    end
    function WeakSet.prototype.has(self, value)
        return self.items[value] == true
    end
    WeakSet[Symbol.species] = WeakSet
end

local function __TS__SourceMapTraceBack(fileName, sourceMap)
    _G.__TS__sourcemap = _G.__TS__sourcemap or ({})
    _G.__TS__sourcemap[fileName] = sourceMap
    if _G.__TS__originalTraceback == nil then
        local originalTraceback = debug.traceback
        _G.__TS__originalTraceback = originalTraceback
        debug.traceback = function(thread, message, level)
            local trace
            if thread == nil and message == nil and level == nil then
                trace = originalTraceback()
            elseif __TS__StringIncludes(_VERSION, "Lua 5.0") then
                trace = originalTraceback((("[Level " .. tostring(level)) .. "] ") .. tostring(message))
            else
                trace = originalTraceback(thread, message, level)
            end
            if type(trace) ~= "string" then
                return trace
            end
            local function replacer(____, file, srcFile, line)
                local fileSourceMap = _G.__TS__sourcemap[file]
                if fileSourceMap ~= nil and fileSourceMap[line] ~= nil then
                    local data = fileSourceMap[line]
                    if type(data) == "number" then
                        return (srcFile .. ":") .. tostring(data)
                    end
                    return (data.file .. ":") .. tostring(data.line)
                end
                return (file .. ":") .. line
            end
            local result = string.gsub(
                trace,
                "([^%s<]+)%.lua:(%d+)",
                function(file, line) return replacer(nil, file .. ".lua", file .. ".ts", line) end
            )
            local function stringReplacer(____, file, line)
                local fileSourceMap = _G.__TS__sourcemap[file]
                if fileSourceMap ~= nil and fileSourceMap[line] ~= nil then
                    local chunkName = (__TS__Match(file, "%[string \"([^\"]+)\"%]"))
                    local sourceName = string.gsub(chunkName, ".lua$", ".ts")
                    local data = fileSourceMap[line]
                    if type(data) == "number" then
                        return (sourceName .. ":") .. tostring(data)
                    end
                    return (data.file .. ":") .. tostring(data.line)
                end
                return (file .. ":") .. line
            end
            result = string.gsub(
                result,
                "(%[string \"[^\"]+\"%]):(%d+)",
                function(file, line) return stringReplacer(nil, file, line) end
            )
            return result
        end
    end
end

local function __TS__Spread(iterable)
    local arr = {}
    if type(iterable) == "string" then
        for i = 0, #iterable - 1 do
            arr[i + 1] = __TS__StringAccess(iterable, i)
        end
    else
        local len = 0
        for ____, item in __TS__Iterator(iterable) do
            len = len + 1
            arr[len] = item
        end
    end
    return __TS__Unpack(arr)
end

local function __TS__StringCharAt(self, pos)
    if pos ~= pos then
        pos = 0
    end
    if pos < 0 then
        return ""
    end
    return string.sub(self, pos + 1, pos + 1)
end

local function __TS__StringCharCodeAt(self, index)
    if index ~= index then
        index = 0
    end
    if index < 0 then
        return 0 / 0
    end
    return string.byte(self, index + 1) or 0 / 0
end

local function __TS__StringEndsWith(self, searchString, endPosition)
    if endPosition == nil or endPosition > #self then
        endPosition = #self
    end
    return string.sub(self, endPosition - #searchString + 1, endPosition) == searchString
end

local function __TS__StringPadEnd(self, maxLength, fillString)
    if fillString == nil then
        fillString = " "
    end
    if maxLength ~= maxLength then
        maxLength = 0
    end
    if maxLength == -math.huge or maxLength == math.huge then
        error("Invalid string length", 0)
    end
    if #self >= maxLength or #fillString == 0 then
        return self
    end
    maxLength = maxLength - #self
    if maxLength > #fillString then
        fillString = fillString .. string.rep(
            fillString,
            math.floor(maxLength / #fillString)
        )
    end
    return self .. string.sub(
        fillString,
        1,
        math.floor(maxLength)
    )
end

local function __TS__StringPadStart(self, maxLength, fillString)
    if fillString == nil then
        fillString = " "
    end
    if maxLength ~= maxLength then
        maxLength = 0
    end
    if maxLength == -math.huge or maxLength == math.huge then
        error("Invalid string length", 0)
    end
    if #self >= maxLength or #fillString == 0 then
        return self
    end
    maxLength = maxLength - #self
    if maxLength > #fillString then
        fillString = fillString .. string.rep(
            fillString,
            math.floor(maxLength / #fillString)
        )
    end
    return string.sub(
        fillString,
        1,
        math.floor(maxLength)
    ) .. self
end

local __TS__StringReplace
do
    local sub = string.sub
    function __TS__StringReplace(source, searchValue, replaceValue)
        local startPos, endPos = string.find(source, searchValue, nil, true)
        if not startPos then
            return source
        end
        local before = sub(source, 1, startPos - 1)
        local replacement = type(replaceValue) == "string" and replaceValue or replaceValue(nil, searchValue, startPos - 1, source)
        local after = sub(source, endPos + 1)
        return (before .. replacement) .. after
    end
end

local __TS__StringSplit
do
    local sub = string.sub
    local find = string.find
    function __TS__StringSplit(source, separator, limit)
        if limit == nil then
            limit = 4294967295
        end
        if limit == 0 then
            return {}
        end
        local result = {}
        local resultIndex = 1
        if separator == nil or separator == "" then
            for i = 1, #source do
                result[resultIndex] = sub(source, i, i)
                resultIndex = resultIndex + 1
            end
        else
            local currentPos = 1
            while resultIndex <= limit do
                local startPos, endPos = find(source, separator, currentPos, true)
                if not startPos then
                    break
                end
                result[resultIndex] = sub(source, currentPos, startPos - 1)
                resultIndex = resultIndex + 1
                currentPos = endPos + 1
            end
            if resultIndex <= limit then
                result[resultIndex] = sub(source, currentPos)
            end
        end
        return result
    end
end

local __TS__StringReplaceAll
do
    local sub = string.sub
    local find = string.find
    function __TS__StringReplaceAll(source, searchValue, replaceValue)
        if type(replaceValue) == "string" then
            local concat = table.concat(
                __TS__StringSplit(source, searchValue),
                replaceValue
            )
            if #searchValue == 0 then
                return (replaceValue .. concat) .. replaceValue
            end
            return concat
        end
        local parts = {}
        local partsIndex = 1
        if #searchValue == 0 then
            parts[1] = replaceValue(nil, "", 0, source)
            partsIndex = 2
            for i = 1, #source do
                parts[partsIndex] = sub(source, i, i)
                parts[partsIndex + 1] = replaceValue(nil, "", i, source)
                partsIndex = partsIndex + 2
            end
        else
            local currentPos = 1
            while true do
                local startPos, endPos = find(source, searchValue, currentPos, true)
                if not startPos then
                    break
                end
                parts[partsIndex] = sub(source, currentPos, startPos - 1)
                parts[partsIndex + 1] = replaceValue(nil, searchValue, startPos - 1, source)
                partsIndex = partsIndex + 2
                currentPos = endPos + 1
            end
            parts[partsIndex] = sub(source, currentPos)
        end
        return table.concat(parts)
    end
end

local function __TS__StringSlice(self, start, ____end)
    if start == nil or start ~= start then
        start = 0
    end
    if ____end ~= ____end then
        ____end = 0
    end
    if start >= 0 then
        start = start + 1
    end
    if ____end ~= nil and ____end < 0 then
        ____end = ____end - 1
    end
    return string.sub(self, start, ____end)
end

local function __TS__StringStartsWith(self, searchString, position)
    if position == nil or position < 0 then
        position = 0
    end
    return string.sub(self, position + 1, #searchString + position) == searchString
end

local function __TS__StringSubstr(self, from, length)
    if from ~= from then
        from = 0
    end
    if length ~= nil then
        if length ~= length or length <= 0 then
            return ""
        end
        length = length + from
    end
    if from >= 0 then
        from = from + 1
    end
    return string.sub(self, from, length)
end

local function __TS__StringTrim(self)
    local result = string.gsub(self, "^[%s ﻿]*(.-)[%s ﻿]*$", "%1")
    return result
end

local function __TS__StringTrimEnd(self)
    local result = string.gsub(self, "[%s ﻿]*$", "")
    return result
end

local function __TS__StringTrimStart(self)
    local result = string.gsub(self, "^[%s ﻿]*", "")
    return result
end

local __TS__SymbolRegistryFor, __TS__SymbolRegistryKeyFor
do
    local symbolRegistry = {}
    function __TS__SymbolRegistryFor(key)
        if not symbolRegistry[key] then
            symbolRegistry[key] = __TS__Symbol(key)
        end
        return symbolRegistry[key]
    end
    function __TS__SymbolRegistryKeyFor(sym)
        for key in pairs(symbolRegistry) do
            if symbolRegistry[key] == sym then
                return key
            end
        end
        return nil
    end
end

local function __TS__TypeOf(value)
    local luaType = type(value)
    if luaType == "table" then
        return "object"
    elseif luaType == "nil" then
        return "undefined"
    else
        return luaType
    end
end

local function __TS__Using(self, cb, ...)
    local args = {...}
    local thrownError
    local ok, result = xpcall(
        function() return cb(__TS__Unpack(args)) end,
        function(err)
            thrownError = err
            return thrownError
        end
    )
    local argArray = {__TS__Unpack(args)}
    do
        local i = #argArray - 1
        while i >= 0 do
            local ____self_0 = argArray[i + 1]
            ____self_0[Symbol.dispose](____self_0)
            i = i - 1
        end
    end
    if not ok then
        error(thrownError, 0)
    end
    return result
end

local function __TS__UsingAsync(self, cb, ...)
    local args = {...}
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        local thrownError
        local ok, result = xpcall(
            function() return cb(
                nil,
                __TS__Unpack(args)
            ) end,
            function(err)
                thrownError = err
                return thrownError
            end
        )
        local argArray = {__TS__Unpack(args)}
        do
            local i = #argArray - 1
            while i >= 0 do
                if argArray[i + 1][Symbol.dispose] ~= nil then
                    local ____self_0 = argArray[i + 1]
                    ____self_0[Symbol.dispose](____self_0)
                end
                if argArray[i + 1][Symbol.asyncDispose] ~= nil then
                    local ____self_1 = argArray[i + 1]
                    __TS__Await(____self_1[Symbol.asyncDispose](____self_1))
                end
                i = i - 1
            end
        end
        if not ok then
            error(thrownError, 0)
        end
        return ____awaiter_resolve(nil, result)
    end)
end

return {
  __TS__ArrayAt = __TS__ArrayAt,
  __TS__ArrayConcat = __TS__ArrayConcat,
  __TS__ArrayEntries = __TS__ArrayEntries,
  __TS__ArrayEvery = __TS__ArrayEvery,
  __TS__ArrayFill = __TS__ArrayFill,
  __TS__ArrayFilter = __TS__ArrayFilter,
  __TS__ArrayForEach = __TS__ArrayForEach,
  __TS__ArrayFind = __TS__ArrayFind,
  __TS__ArrayFindIndex = __TS__ArrayFindIndex,
  __TS__ArrayFrom = __TS__ArrayFrom,
  __TS__ArrayIncludes = __TS__ArrayIncludes,
  __TS__ArrayIndexOf = __TS__ArrayIndexOf,
  __TS__ArrayIsArray = __TS__ArrayIsArray,
  __TS__ArrayJoin = __TS__ArrayJoin,
  __TS__ArrayMap = __TS__ArrayMap,
  __TS__ArrayPush = __TS__ArrayPush,
  __TS__ArrayPushArray = __TS__ArrayPushArray,
  __TS__ArrayReduce = __TS__ArrayReduce,
  __TS__ArrayReduceRight = __TS__ArrayReduceRight,
  __TS__ArrayReverse = __TS__ArrayReverse,
  __TS__ArrayUnshift = __TS__ArrayUnshift,
  __TS__ArraySort = __TS__ArraySort,
  __TS__ArraySlice = __TS__ArraySlice,
  __TS__ArraySome = __TS__ArraySome,
  __TS__ArraySplice = __TS__ArraySplice,
  __TS__ArrayToObject = __TS__ArrayToObject,
  __TS__ArrayFlat = __TS__ArrayFlat,
  __TS__ArrayFlatMap = __TS__ArrayFlatMap,
  __TS__ArraySetLength = __TS__ArraySetLength,
  __TS__ArrayToReversed = __TS__ArrayToReversed,
  __TS__ArrayToSorted = __TS__ArrayToSorted,
  __TS__ArrayToSpliced = __TS__ArrayToSpliced,
  __TS__ArrayWith = __TS__ArrayWith,
  __TS__AsyncAwaiter = __TS__AsyncAwaiter,
  __TS__Await = __TS__Await,
  __TS__Class = __TS__Class,
  __TS__ClassExtends = __TS__ClassExtends,
  __TS__CloneDescriptor = __TS__CloneDescriptor,
  __TS__CountVarargs = __TS__CountVarargs,
  __TS__Decorate = __TS__Decorate,
  __TS__DecorateLegacy = __TS__DecorateLegacy,
  __TS__DecorateParam = __TS__DecorateParam,
  __TS__Delete = __TS__Delete,
  __TS__DelegatedYield = __TS__DelegatedYield,
  __TS__DescriptorGet = __TS__DescriptorGet,
  __TS__DescriptorSet = __TS__DescriptorSet,
  Error = Error,
  RangeError = RangeError,
  ReferenceError = ReferenceError,
  SyntaxError = SyntaxError,
  TypeError = TypeError,
  URIError = URIError,
  __TS__FunctionBind = __TS__FunctionBind,
  __TS__Generator = __TS__Generator,
  __TS__InstanceOf = __TS__InstanceOf,
  __TS__InstanceOfObject = __TS__InstanceOfObject,
  __TS__Iterator = __TS__Iterator,
  __TS__LuaIteratorSpread = __TS__LuaIteratorSpread,
  Map = Map,
  __TS__MapGroupBy = __TS__MapGroupBy,
  __TS__Match = __TS__Match,
  __TS__MathAtan2 = __TS__MathAtan2,
  __TS__MathModf = __TS__MathModf,
  __TS__MathSign = __TS__MathSign,
  __TS__MathTrunc = __TS__MathTrunc,
  __TS__New = __TS__New,
  __TS__Number = __TS__Number,
  __TS__NumberIsFinite = __TS__NumberIsFinite,
  __TS__NumberIsInteger = __TS__NumberIsInteger,
  __TS__NumberIsNaN = __TS__NumberIsNaN,
  __TS__ParseInt = __TS__ParseInt,
  __TS__ParseFloat = __TS__ParseFloat,
  __TS__NumberToString = __TS__NumberToString,
  __TS__NumberToFixed = __TS__NumberToFixed,
  __TS__ObjectAssign = __TS__ObjectAssign,
  __TS__ObjectDefineProperty = __TS__ObjectDefineProperty,
  __TS__ObjectEntries = __TS__ObjectEntries,
  __TS__ObjectFromEntries = __TS__ObjectFromEntries,
  __TS__ObjectGetOwnPropertyDescriptor = __TS__ObjectGetOwnPropertyDescriptor,
  __TS__ObjectGetOwnPropertyDescriptors = __TS__ObjectGetOwnPropertyDescriptors,
  __TS__ObjectGroupBy = __TS__ObjectGroupBy,
  __TS__ObjectKeys = __TS__ObjectKeys,
  __TS__ObjectRest = __TS__ObjectRest,
  __TS__ObjectValues = __TS__ObjectValues,
  __TS__ParseFloat = __TS__ParseFloat,
  __TS__ParseInt = __TS__ParseInt,
  __TS__Promise = __TS__Promise,
  __TS__PromiseAll = __TS__PromiseAll,
  __TS__PromiseAllSettled = __TS__PromiseAllSettled,
  __TS__PromiseAny = __TS__PromiseAny,
  __TS__PromiseRace = __TS__PromiseRace,
  Set = Set,
  __TS__SetDescriptor = __TS__SetDescriptor,
  __TS__SparseArrayNew = __TS__SparseArrayNew,
  __TS__SparseArrayPush = __TS__SparseArrayPush,
  __TS__SparseArraySpread = __TS__SparseArraySpread,
  WeakMap = WeakMap,
  WeakSet = WeakSet,
  __TS__SourceMapTraceBack = __TS__SourceMapTraceBack,
  __TS__Spread = __TS__Spread,
  __TS__StringAccess = __TS__StringAccess,
  __TS__StringCharAt = __TS__StringCharAt,
  __TS__StringCharCodeAt = __TS__StringCharCodeAt,
  __TS__StringEndsWith = __TS__StringEndsWith,
  __TS__StringIncludes = __TS__StringIncludes,
  __TS__StringPadEnd = __TS__StringPadEnd,
  __TS__StringPadStart = __TS__StringPadStart,
  __TS__StringReplace = __TS__StringReplace,
  __TS__StringReplaceAll = __TS__StringReplaceAll,
  __TS__StringSlice = __TS__StringSlice,
  __TS__StringSplit = __TS__StringSplit,
  __TS__StringStartsWith = __TS__StringStartsWith,
  __TS__StringSubstr = __TS__StringSubstr,
  __TS__StringSubstring = __TS__StringSubstring,
  __TS__StringTrim = __TS__StringTrim,
  __TS__StringTrimEnd = __TS__StringTrimEnd,
  __TS__StringTrimStart = __TS__StringTrimStart,
  __TS__Symbol = __TS__Symbol,
  Symbol = Symbol,
  __TS__SymbolRegistryFor = __TS__SymbolRegistryFor,
  __TS__SymbolRegistryKeyFor = __TS__SymbolRegistryKeyFor,
  __TS__TypeOf = __TS__TypeOf,
  __TS__Unpack = __TS__Unpack,
  __TS__Using = __TS__Using,
  __TS__UsingAsync = __TS__UsingAsync
}
 end,
["ABE_Showfile.Fixtures.Patch"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__NumberIsInteger = ____lualib.__TS__NumberIsInteger
local __TS__StringTrim = ____lualib.__TS__StringTrim
local ____exports = {}
function ____exports.GetPatchedFixtureNumber(fixture)
    local number = fixture.no
    if type(number) ~= "number" or not __TS__NumberIsInteger(number) then
        return nil
    end
    return number
end
function ____exports.GetPatchContext()
    local patch = Patch()
    if patch == nil then
        Echo("[ABE] Patch() = NIL")
        return nil
    end
    local stages = patch.Stages
    if stages == nil then
        Echo("[ABE] Patch().Stages = NIL")
        return nil
    end
    local stage = stages[1]
    if stage == nil then
        Echo("[ABE] Stage 1 = NIL")
        return nil
    end
    local fixtures = stage.Fixtures
    if fixtures == nil then
        Echo("[ABE] Stage 1.Fixtures = NIL")
        return nil
    end
    return {patch = patch, stage = stage, fixtures = fixtures}
end
function ____exports.GetPatchFixtures(fixtures)
    local result = {}
    if fixtures == nil then
        return result
    end
    local index = 1
    while true do
        local fixture = fixtures[index]
        if fixture == nil then
            break
        end
        result[#result + 1] = fixture
        index = index + 1
    end
    return result
end
function ____exports.FindGroupingFixture(fixtures, number)
    if fixtures == nil then
        return nil
    end
    local patchFixtures = ____exports.GetPatchFixtures(fixtures)
    do
        local i = 0
        while i < #patchFixtures do
            local fixture = patchFixtures[i + 1]
            local fixtureNumber = ____exports.GetPatchedFixtureNumber(fixture)
            if fixtureNumber == number then
                return fixture
            end
            i = i + 1
        end
    end
    return nil
end
function ____exports.GetFixtureChildren(grouping)
    local children = {}
    if grouping == nil then
        return children
    end
    local index = 1
    while true do
        local child = grouping[index]
        if child == nil then
            break
        end
        children[#children + 1] = child
        index = index + 1
    end
    return children
end
function ____exports.GetPatchedFixtureName(fixture)
    local name = fixture.name
    if type(name) ~= "string" or #__TS__StringTrim(name) == 0 then
        return nil
    end
    return __TS__StringTrim(name)
end
function ____exports.GetObjectChildCount(obj)
    if obj == nil then
        return 0
    end
    do
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local fn = obj.Count
            if type(fn) == "function" then
                local result = obj.Count()
                if type(result) == "number" and __TS__NumberIsInteger(result) then
                    return true, result
                end
            end
        end)
        if ____try and ____hasReturned then
            return ____returnValue
        end
    end
    local count = 0
    local index = 1
    while true do
        local child = nil
        local ok = true
        do
            local function ____catch(err)
                ok = false
            end
            local ____try, ____hasReturned = pcall(function()
                child = obj[index]
            end)
            if not ____try then
                ____catch(____hasReturned)
            end
        end
        if not ok or child == nil then
            break
        end
        count = count + 1
        index = index + 1
    end
    return count
end
function ____exports.GetObjectChildren(obj)
    local result = {}
    if obj == nil then
        return result
    end
    local index = 1
    while true do
        local child = nil
        local ok = true
        do
            local function ____catch(err)
                ok = false
            end
            local ____try, ____hasReturned = pcall(function()
                child = obj[index]
            end)
            if not ____try then
                ____catch(____hasReturned)
            end
        end
        if not ok or child == nil then
            break
        end
        result[#result + 1] = child
        index = index + 1
    end
    return result
end
function ____exports.HasChildren(obj)
    return ____exports.GetObjectChildCount(obj) > 0
end
function ____exports.DebugPatchFixtures(fixtures)
    Echo("[ABE] ================================")
    Echo("[ABE] DIRECT PATCH FIXTURES")
    Echo("[ABE] ================================")
    local patchFixtures = ____exports.GetPatchFixtures(fixtures)
    do
        local i = 0
        while i < #patchFixtures do
            local fixture = patchFixtures[i + 1]
            local number = ____exports.GetPatchedFixtureNumber(fixture)
            local name = ____exports.GetPatchedFixtureName(fixture)
            Echo((((("[ABE] PATCH OBJECT " .. tostring(i + 1)) .. ": ") .. tostring(number)) .. " ") .. tostring(name))
            i = i + 1
        end
    end
    Echo("[ABE] DIRECT PATCH FIXTURES END")
end
return ____exports
 end,
["ABE_Showfile.Core.Zones"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringPadStart = ____lualib.__TS__StringPadStart
local __TS__StringTrim = ____lualib.__TS__StringTrim
local __TS__NumberIsInteger = ____lualib.__TS__NumberIsInteger
local ____exports = {}
local ____Patch = require("ABE_Showfile.Fixtures.Patch")
local GetPatchContext = ____Patch.GetPatchContext
local FindGroupingFixture = ____Patch.FindGroupingFixture
local GetPatchedFixtureName = ____Patch.GetPatchedFixtureName
local DefaultZoneNames = {
    "SPOT 1",
    "SPOT 2",
    "BEAM",
    "WASH",
    "LEDBAR",
    "FX",
    "BLINDER"
}
local ZoneCountVariable = "ABE_ZoneCount"
local ZoneOverridePrefix = "ABE_ZoneNameOverride_"
local MinZoneId = 1
local MaxZoneId = 99
local function CreateZone(id, name)
    return {
        id = id,
        key = "Z" .. __TS__StringPadStart(
            tostring(id),
            2,
            "0"
        ),
        name = name,
        start = id * 1000,
        ["end"] = id * 1000 + 999
    }
end
local function GetFallbackZoneName(id)
    if id <= #DefaultZoneNames then
        return DefaultZoneNames[id]
    end
    return "ZONE " .. tostring(id)
end
local function GetPatchZoneName(id)
    local context = GetPatchContext()
    if context == nil then
        return nil
    end
    local groupingNumber = id * 1000
    local grouping = FindGroupingFixture(context.fixtures, groupingNumber)
    if grouping == nil then
        return nil
    end
    return GetPatchedFixtureName(grouping)
end
local function HasPatchZone(id)
    local context = GetPatchContext()
    if context == nil then
        return false
    end
    return FindGroupingFixture(context.fixtures, id * 1000) ~= nil
end
local function GetHighestPatchZoneId()
    local context = GetPatchContext()
    if context == nil then
        return 0
    end
    local highest = 0
    do
        local id = MinZoneId
        while id <= MaxZoneId do
            if FindGroupingFixture(context.fixtures, id * 1000) ~= nil then
                highest = id
            end
            id = id + 1
        end
    end
    return highest
end
local function GetStoredZoneOverride(id)
    local key = "Z" .. __TS__StringPadStart(
        tostring(id),
        2,
        "0"
    )
    local storedName = GetVar(
        GlobalVars(),
        ZoneOverridePrefix .. key
    )
    if type(storedName) ~= "string" or #__TS__StringTrim(storedName) == 0 then
        return nil
    end
    return __TS__StringTrim(storedName)
end
local function GetZoneName(id)
    local override = GetStoredZoneOverride(id)
    if override ~= nil then
        return override
    end
    local patchName = GetPatchZoneName(id)
    if patchName ~= nil then
        return patchName
    end
    return GetFallbackZoneName(id)
end
local function GetStoredZoneCount()
    local value = GetVar(
        GlobalVars(),
        ZoneCountVariable
    )
    if type(value) ~= "number" or not __TS__NumberIsInteger(value) then
        return #DefaultZoneNames
    end
    if value < MinZoneId then
        return MinZoneId
    end
    if value > MaxZoneId then
        return MaxZoneId
    end
    return value
end
function ____exports.LoadZones()
    local storedZoneCount = GetStoredZoneCount()
    local highestPatchZoneId = GetHighestPatchZoneId()
    local effectiveZoneCount = math.max(storedZoneCount, highestPatchZoneId)
    local zones = {}
    do
        local id = MinZoneId
        while id <= effectiveZoneCount do
            zones[#zones + 1] = CreateZone(
                id,
                GetZoneName(id)
            )
            id = id + 1
        end
    end
    return zones
end
function ____exports.SetZoneName(zone, name)
    local cleanName = __TS__StringTrim(name)
    if #cleanName == 0 then
        return false
    end
    local patchName = GetPatchZoneName(zone.id)
    if patchName ~= nil and cleanName == patchName then
        return DelVar(
            GlobalVars(),
            ZoneOverridePrefix .. zone.key
        )
    end
    return SetVar(
        GlobalVars(),
        ZoneOverridePrefix .. zone.key,
        cleanName
    )
end
function ____exports.ResetZoneName(zone)
    return DelVar(
        GlobalVars(),
        ZoneOverridePrefix .. zone.key
    )
end
function ____exports.AddZone()
    local storedZoneCount = GetStoredZoneCount()
    local highestPatchZoneId = GetHighestPatchZoneId()
    local currentHighest = math.max(storedZoneCount, highestPatchZoneId)
    if currentHighest >= MaxZoneId then
        return nil
    end
    local newId = currentHighest + 1
    local newZone = CreateZone(
        newId,
        GetZoneName(newId)
    )
    local result = SetVar(
        GlobalVars(),
        ZoneCountVariable,
        newId
    )
    if not result then
        return nil
    end
    return newZone
end
function ____exports.RemoveLastZone()
    local storedZoneCount = GetStoredZoneCount()
    if storedZoneCount <= MinZoneId then
        return false
    end
    local removedId = storedZoneCount
    local result = SetVar(
        GlobalVars(),
        ZoneCountVariable,
        removedId - 1
    )
    if not result then
        return false
    end
    DelVar(
        GlobalVars(),
        (ZoneOverridePrefix .. "Z") .. __TS__StringPadStart(
            tostring(removedId),
            2,
            "0"
        )
    )
    return true
end
function ____exports.GetDefaultZones()
    local zones = {}
    do
        local id = MinZoneId
        while id <= #DefaultZoneNames do
            zones[#zones + 1] = CreateZone(
                id,
                GetZoneName(id)
            )
            id = id + 1
        end
    end
    return zones
end
function ____exports.GetMaxZoneId()
    return MaxZoneId
end
return ____exports
 end,
["ABE_Showfile.Fixtures.Types"] = function(...) 
local ____exports = {}
function ____exports.CreateEmptyCapabilities()
    return {
        dimmer = false,
        pan = false,
        tilt = false,
        color = false,
        zoom = false,
        focus = false,
        gobo1 = false,
        gobo2 = false,
        prism = false,
        frost = false,
        strobe = false,
        zoomAttribute = nil,
        frostAttribute = nil,
        prismAttribute = nil
    }
end
function ____exports.MergeCapabilities(target, source)
    return {
        dimmer = target.dimmer or source.dimmer,
        pan = target.pan or source.pan,
        tilt = target.tilt or source.tilt,
        color = target.color or source.color,
        zoom = target.zoom or source.zoom,
        focus = target.focus or source.focus,
        gobo1 = target.gobo1 or source.gobo1,
        gobo2 = target.gobo2 or source.gobo2,
        prism = target.prism or source.prism,
        frost = target.frost or source.frost,
        strobe = target.strobe or source.strobe,
        zoomAttribute = target.zoomAttribute ~= nil and target.zoomAttribute or source.zoomAttribute,
        frostAttribute = target.frostAttribute ~= nil and target.frostAttribute or source.frostAttribute,
        prismAttribute = target.prismAttribute ~= nil and target.prismAttribute or source.prismAttribute
    }
end
return ____exports
 end,
["ABE_Showfile.Fixtures.Capabilities"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringTrim = ____lualib.__TS__StringTrim
local __TS__ArrayIsArray = ____lualib.__TS__ArrayIsArray
local ____exports = {}
local ____Types = require("ABE_Showfile.Fixtures.Types")
local CreateEmptyCapabilities = ____Types.CreateEmptyCapabilities
local function ContainsAttribute(source, tokens)
    local lower = string.lower(source)
    do
        local i = 0
        while i < #tokens do
            if (string.find(lower, tokens[i + 1], nil, true) or 0) - 1 >= 0 then
                return true
            end
            i = i + 1
        end
    end
    return false
end
function ____exports.ApplyAttributeName(caps, name)
    if ContainsAttribute(name, {"dimmer"}) then
        caps.dimmer = true
        return
    end
    if ContainsAttribute(name, {"pan"}) then
        caps.pan = true
        return
    end
    if ContainsAttribute(name, {"tilt"}) then
        caps.tilt = true
        return
    end
    if ContainsAttribute(name, {"colorrgb", "cto", "color"}) then
        caps.color = true
        return
    end
    if ContainsAttribute(name, {"zoom"}) then
        caps.zoom = true
        if caps.zoomAttribute == nil then
            caps.zoomAttribute = name
        end
        return
    end
    if ContainsAttribute(name, {"focus"}) then
        caps.focus = true
        return
    end
    if ContainsAttribute(name, {"gobo1"}) then
        caps.gobo1 = true
        return
    end
    if ContainsAttribute(name, {"gobo2"}) then
        caps.gobo2 = true
        return
    end
    if ContainsAttribute(name, {"prism"}) then
        caps.prism = true
        if caps.prismAttribute == nil then
            caps.prismAttribute = name
        end
        return
    end
    if ContainsAttribute(name, {"frost"}) then
        caps.frost = true
        if caps.frostAttribute == nil then
            caps.frostAttribute = name
        end
        return
    end
    if ContainsAttribute(name, {"shutter", "strobe", "stro"}) then
        caps.strobe = true
        return
    end
end
local function GetUIChannelAttributeName(channel)
    if channel == nil then
        return nil
    end
    do
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local subAttr = channel.SUBATTRIBUTE
            if type(subAttr) == "string" and #__TS__StringTrim(subAttr) > 0 then
                return true, __TS__StringTrim(subAttr)
            end
        end)
        if ____try and ____hasReturned then
            return ____returnValue
        end
    end
    do
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local index = channel.INDEX
            if type(index) == "number" then
                local attribute = GetAttributeByUIChannel(index - 1)
                local attributeName = attribute and attribute.name
                if type(attributeName) == "string" and #__TS__StringTrim(attributeName) > 0 then
                    return true, __TS__StringTrim(attributeName)
                end
            end
        end)
        if ____try and ____hasReturned then
            return ____returnValue
        end
    end
    return nil
end
local function DetectFromChannels(channels, caps)
    local checked = 0
    do
        local i = 0
        while i < #channels do
            do
                local name = GetUIChannelAttributeName(channels[i + 1])
                if name == nil then
                    goto __continue30
                end
                checked = checked + 1
                ____exports.ApplyAttributeName(caps, name)
            end
            ::__continue30::
            i = i + 1
        end
    end
    return checked
end
function ____exports.DetectCapabilities(fixture)
    local caps = CreateEmptyCapabilities()
    if fixture == nil then
        return {caps = caps, channels = 0}
    end
    local channels = {}
    do
        pcall(function()
            local returned = GetUIChannels(fixture, true)
            if __TS__ArrayIsArray(returned) then
                channels = returned
            end
        end)
    end
    return {
        caps = caps,
        channels = DetectFromChannels(channels, caps)
    }
end
return ____exports
 end,
["ABE_Showfile.Fixtures.Numbers"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__NumberIsInteger = ____lualib.__TS__NumberIsInteger
local Error = ____lualib.Error
local RangeError = ____lualib.RangeError
local ReferenceError = ____lualib.ReferenceError
local SyntaxError = ____lualib.SyntaxError
local TypeError = ____lualib.TypeError
local URIError = ____lualib.URIError
local __TS__New = ____lualib.__TS__New
local ____exports = {}
function ____exports.GetGroupingFixtureNumber(zone)
    return zone.start
end
function ____exports.GetFixtureNumber(zone, offset)
    if not __TS__NumberIsInteger(offset) then
        error(
            __TS__New(Error, "[ABE] Fixture offset must be an integer."),
            0
        )
    end
    if offset < 1 or offset > 999 then
        error(
            __TS__New(Error, "[ABE] Fixture offset must be between 1 and 999."),
            0
        )
    end
    return zone.start + offset
end
function ____exports.IsGroupingFixture(zone, number)
    return number == zone.start
end
function ____exports.IsFixture(zone, number)
    return __TS__NumberIsInteger(number) and number > zone.start and number <= zone["end"]
end
function ____exports.GetFixtureOffset(zone, number)
    if not ____exports.IsFixture(zone, number) then
        error(
            __TS__New(
                Error,
                ((("[ABE] Number " .. tostring(number)) .. " is not a fixture in ") .. zone.key) .. "."
            ),
            0
        )
    end
    return number - zone.start
end
return ____exports
 end,
["ABE_Showfile.Fixtures.Validation"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringTrim = ____lualib.__TS__StringTrim
local ____exports = {}
local function AddIssue(issues, severity, zone, message)
    issues[#issues + 1] = {severity = severity, zoneId = zone.zone.id, zoneKey = zone.zone.key, message = message}
end
local function ValidateGrouping(zone, issues)
    local expectedNumber = zone.zone.start
    if zone.grouping == nil then
        AddIssue(
            issues,
            "ERROR",
            zone,
            ("Grouping " .. tostring(expectedNumber)) .. " not found."
        )
        return
    end
    if zone.grouping.number ~= expectedNumber then
        AddIssue(
            issues,
            "ERROR",
            zone,
            ((("Grouping has number " .. tostring(zone.grouping.number)) .. ", expected ") .. tostring(expectedNumber)) .. "."
        )
    end
end
local function ValidateFixture(zone, fixture, issues)
    local number = fixture.number
    if number <= zone.zone.start then
        AddIssue(
            issues,
            "ERROR",
            zone,
            ("Fixture " .. tostring(number)) .. " is inside the reserved grouping slot."
        )
        return
    end
    if number > zone.zone["end"] then
        AddIssue(
            issues,
            "ERROR",
            zone,
            ((((("Fixture " .. tostring(number)) .. " is outside zone range ") .. tostring(zone.zone.start)) .. "-") .. tostring(zone.zone["end"])) .. "."
        )
        return
    end
    if fixture.parentNumber ~= zone.zone.start then
        AddIssue(
            issues,
            "WARNING",
            zone,
            ((((("Fixture " .. tostring(number)) .. " has parent ") .. tostring(fixture.parentNumber)) .. ", expected ") .. tostring(zone.zone.start)) .. "."
        )
    end
    if #__TS__StringTrim(fixture.name) == 0 then
        AddIssue(
            issues,
            "WARNING",
            zone,
            ("Fixture " .. tostring(number)) .. " has an empty name."
        )
    end
end
local function ValidateDuplicateNumbers(zone, issues)
    local numbers = {}
    do
        local i = 0
        while i < #zone.fixtures do
            local fixture = zone.fixtures[i + 1]
            local number = fixture.number
            do
                local j = 0
                while j < #numbers do
                    if numbers[j + 1] == number then
                        AddIssue(
                            issues,
                            "ERROR",
                            zone,
                            ("Duplicate fixture number " .. tostring(number)) .. "."
                        )
                        break
                    end
                    j = j + 1
                end
            end
            numbers[#numbers + 1] = number
            i = i + 1
        end
    end
end
local function ValidateZone(zone, issues)
    ValidateGrouping(zone, issues)
    do
        local i = 0
        while i < #zone.fixtures do
            ValidateFixture(zone, zone.fixtures[i + 1], issues)
            i = i + 1
        end
    end
    ValidateDuplicateNumbers(zone, issues)
end
function ____exports.ValidateDiscovery(discovery)
    local issues = {}
    do
        local i = 0
        while i < #discovery.zones do
            ValidateZone(discovery.zones[i + 1], issues)
            i = i + 1
        end
    end
    return {valid = #issues == 0, issues = issues}
end
function ____exports.DebugValidation(result)
    Echo("[ABE] ================================")
    Echo("[ABE] VALIDATION")
    Echo("[ABE] ================================")
    if #result.issues == 0 then
        Echo("[ABE] PATCH VALIDATION: OK")
        Echo("[ABE] No validation issues found.")
        Echo("[ABE] ================================")
        Echo("[ABE] VALIDATION COMPLETE")
        Echo("[ABE] ================================")
        return
    end
    do
        local i = 0
        while i < #result.issues do
            local issue = result.issues[i + 1]
            Echo((((("[ABE] " .. issue.severity) .. " ") .. issue.zoneKey) .. ": ") .. issue.message)
            i = i + 1
        end
    end
    Echo("[ABE] Validation issues: " .. tostring(#result.issues))
    Echo("[ABE] ================================")
    Echo("[ABE] VALIDATION COMPLETE")
    Echo("[ABE] ================================")
end
return ____exports
 end,
["ABE_Showfile.Fixtures.Discovery"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__NumberIsInteger = ____lualib.__TS__NumberIsInteger
local __TS__StringSplit = ____lualib.__TS__StringSplit
local ____exports = {}
local ____Zones = require("ABE_Showfile.Core.Zones")
local LoadZones = ____Zones.LoadZones
local ____Capabilities = require("ABE_Showfile.Fixtures.Capabilities")
local DetectCapabilities = ____Capabilities.DetectCapabilities
local ____Numbers = require("ABE_Showfile.Fixtures.Numbers")
local GetGroupingFixtureNumber = ____Numbers.GetGroupingFixtureNumber
local ____Patch = require("ABE_Showfile.Fixtures.Patch")
local GetPatchContext = ____Patch.GetPatchContext
local FindGroupingFixture = ____Patch.FindGroupingFixture
local GetPatchedFixtureNumber = ____Patch.GetPatchedFixtureNumber
local GetPatchedFixtureName = ____Patch.GetPatchedFixtureName
local GetObjectChildren = ____Patch.GetObjectChildren
local GetPatchFixtures = ____Patch.GetPatchFixtures
local ____Validation = require("ABE_Showfile.Fixtures.Validation")
local ValidateDiscovery = ____Validation.ValidateDiscovery
local DebugValidation = ____Validation.DebugValidation
local function CreateGroupingModel(zone)
    return {
        number = GetGroupingFixtureNumber(zone),
        name = zone.name,
        zone = zone
    }
end
local function ReadPositionValue(fixtureHandle, property)
    do
        local function ____catch(err)
            return true, nil
        end
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local getter = fixtureHandle.Get
            if type(getter) ~= "function" then
                return true, nil
            end
            local value = getter.call(fixtureHandle, property)
            if type(value) == "number" then
                return true, value
            end
            if type(value) == "string" then
                local parsed = tonumber(value)
                if type(parsed) == "number" then
                    return true, parsed
                end
            end
        end)
        if not ____try then
            ____hasReturned, ____returnValue = ____catch(____hasReturned)
        end
        if ____hasReturned then
            return ____returnValue
        end
    end
    return nil
end
local function BuildFixturePosition(fixtureHandle)
    local x = ReadPositionValue(fixtureHandle, "Pos X")
    local y = ReadPositionValue(fixtureHandle, "Pos Y")
    local z = ReadPositionValue(fixtureHandle, "Pos Z")
    local rotX = ReadPositionValue(fixtureHandle, "Rot X")
    local rotY = ReadPositionValue(fixtureHandle, "Rot Y")
    local rotZ = ReadPositionValue(fixtureHandle, "Rot Z")
    return {
        x = x,
        y = y,
        z = z,
        rotX = rotX,
        rotY = rotY,
        rotZ = rotZ,
        available = x ~= nil or y ~= nil or z ~= nil or rotX ~= nil or rotY ~= nil or rotZ ~= nil
    }
end
local function BuildSubfixtures(fixtureHandle, number)
    local subfixtures = {}
    local cell = 0
    local function WalkChildren(parent, parentAddress, depth)
        local children = GetObjectChildren(parent)
        do
            local i = 0
            while i < #children do
                do
                    local child = children[i + 1]
                    if child == nil or child == nil then
                        goto __continue14
                    end
                    local childNo = nil
                    do
                        local function ____catch(err)
                            childNo = nil
                        end
                        local ____try, ____hasReturned = pcall(function()
                            local rawNo = child.no
                            if type(rawNo) == "number" and __TS__NumberIsInteger(rawNo) then
                                childNo = rawNo
                            end
                        end)
                        if not ____try then
                            ____catch(____hasReturned)
                        end
                    end
                    if childNo == nil then
                        goto __continue14
                    end
                    local address = (parentAddress .. ".") .. tostring(childNo)
                    local childChildren = GetObjectChildren(child)
                    local isLeaf = #childChildren == 0
                    cell = cell + 1
                    subfixtures[#subfixtures + 1] = {
                        cell = cell,
                        parentNumber = number,
                        address = address,
                        depth = depth,
                        isLeaf = isLeaf
                    }
                    WalkChildren(child, address, depth + 1)
                end
                ::__continue14::
                i = i + 1
            end
        end
    end
    WalkChildren(
        fixtureHandle,
        tostring(number),
        1
    )
    if #subfixtures == 0 then
        subfixtures[#subfixtures + 1] = {
            cell = 1,
            parentNumber = number,
            address = tostring(number),
            depth = 0,
            isLeaf = true
        }
    end
    return subfixtures
end
local function BuildFixtureProfile(number, subfixtures)
    local leafCount = 0
    local maxDepth = 0
    local hierarchical = false
    local leafAddresses = {}
    local domainMap = {}
    do
        local i = 0
        while i < #subfixtures do
            do
                local sub = subfixtures[i + 1]
                if sub.depth > maxDepth then
                    maxDepth = sub.depth
                end
                if not sub.isLeaf then
                    goto __continue23
                end
                leafCount = leafCount + 1
                leafAddresses[#leafAddresses + 1] = sub.address
                local parts = __TS__StringSplit(sub.address, ".")
                local key = #parts > 2 and parts[2] or "ROOT"
                if #parts > 2 then
                    hierarchical = true
                end
                local domain = nil
                do
                    local d = 0
                    while d < #domainMap do
                        if domainMap[d + 1].key == key then
                            domain = domainMap[d + 1]
                        end
                        d = d + 1
                    end
                end
                if domain == nil then
                    domain = {
                        key = key,
                        masterAddress = key == "ROOT" and tostring(number) or (tostring(number) .. ".") .. key,
                        leafAddresses = {}
                    }
                    domainMap[#domainMap + 1] = domain
                end
                local ____domain_leafAddresses_0 = domain.leafAddresses
                ____domain_leafAddresses_0[#____domain_leafAddresses_0 + 1] = sub.address
            end
            ::__continue23::
            i = i + 1
        end
    end
    local domains = {}
    local domainKeys = {}
    do
        local i = 0
        while i < #domainMap do
            local domain = domainMap[i + 1]
            domainKeys[#domainKeys + 1] = domain.key
            domains[#domains + 1] = {key = domain.key, masterAddress = domain.masterAddress, leafAddresses = domain.leafAddresses, leafCount = #domain.leafAddresses}
            i = i + 1
        end
    end
    return {
        multiInstance = #subfixtures > 1,
        hierarchical = hierarchical,
        leafCount = leafCount,
        maxDepth = maxDepth,
        domainKeys = domainKeys,
        domains = domains,
        leafAddresses = leafAddresses
    }
end
function ____exports.IsFixtureMultiInstance(fixture)
    return fixture.profile.multiInstance
end
function ____exports.IsFixtureHierarchical(fixture)
    return fixture.profile.hierarchical
end
function ____exports.GetFixtureDomainKeys(fixture)
    return fixture.profile.domainKeys
end
local function DiscoverFixture(zone, fixtureHandle)
    local number = GetPatchedFixtureNumber(fixtureHandle)
    if number == nil then
        Echo("[ABE] Fixture without valid number")
        return nil
    end
    if number <= zone.start or number > zone["end"] then
        return nil
    end
    local name = GetPatchedFixtureName(fixtureHandle)
    if name == nil then
        Echo(("[ABE] Fixture " .. tostring(number)) .. " has no valid name")
        return nil
    end
    local subfixtures = BuildSubfixtures(fixtureHandle, number)
    local capability = DetectCapabilities(fixtureHandle)
    local profile = BuildFixtureProfile(number, subfixtures)
    local position = BuildFixturePosition(fixtureHandle)
    return {
        number = number,
        name = name,
        zone = zone,
        parentNumber = GetGroupingFixtureNumber(zone),
        subfixtures = subfixtures,
        subfixtureCount = #subfixtures,
        capabilities = capability.caps,
        channelCount = capability.channels,
        profile = profile,
        position = position
    }
end
local function DiscoverZone(fixturesHandle, zone)
    local groupingNumber = GetGroupingFixtureNumber(zone)
    local groupingHandle = FindGroupingFixture(fixturesHandle, groupingNumber)
    if groupingHandle == nil then
        Echo(((((("[ABE] Grouping not found: " .. zone.key) .. " ") .. zone.name) .. " [") .. tostring(groupingNumber)) .. "]")
        return {zone = zone, grouping = nil, fixtures = {}}
    end
    local grouping = CreateGroupingModel(zone)
    Echo((("[ABE] " .. zone.key) .. " grouping: ") .. tostring(groupingHandle))
    local children = GetObjectChildren(groupingHandle)
    local discoveredFixtures = {}
    do
        local i = 0
        while i < #children do
            do
                local fixture = DiscoverFixture(zone, children[i + 1])
                if fixture == nil then
                    goto __continue43
                end
                discoveredFixtures[#discoveredFixtures + 1] = fixture
                Echo(((((((((((((("[ABE] " .. zone.key) .. " fixture: ") .. tostring(fixture.number)) .. " ") .. fixture.name) .. " (") .. tostring(fixture.subfixtureCount)) .. " cells, depth=") .. tostring(fixture.profile.maxDepth)) .. ", domains=") .. tostring(#fixture.profile.domainKeys)) .. ", 3D=") .. tostring(fixture.position.available)) .. ")")
            end
            ::__continue43::
            i = i + 1
        end
    end
    return {zone = zone, grouping = grouping, fixtures = discoveredFixtures}
end
function ____exports.GetZoneSubfixtureCount(zone)
    local count = 0
    do
        local i = 0
        while i < #zone.fixtures do
            count = count + zone.fixtures[i + 1].subfixtureCount
            i = i + 1
        end
    end
    return count
end
function ____exports.DebugSubfixtures()
    local context = GetPatchContext()
    if context == nil then
        Echo("[ABE] DEBUG subfixture probe failed: patch unavailable")
        return
    end
    Echo("[ABE] =======================================")
    Echo("[ABE] RAW SUBFIXTURE HIERARCHY")
    Echo("[ABE] =======================================")
    local fixtures = GetPatchFixtures(context.fixtures)
    local inspected = 0
    local function PrintChildren(parent, parentAddress, depth)
        local children = GetObjectChildren(parent)
        do
            local i = 0
            while i < #children do
                do
                    local child = children[i + 1]
                    local childNo = GetPatchedFixtureNumber(child)
                    if childNo == nil then
                        goto __continue52
                    end
                    local address = (parentAddress .. ".") .. tostring(childNo)
                    local childName = GetPatchedFixtureName(child)
                    local grandchildren = GetObjectChildren(child)
                    Echo(((((("[ABE] " .. address) .. (childName ~= nil and " " .. childName or "")) .. " ") .. (#grandchildren == 0 and "[LEAF]" or "[NODE]")) .. " depth=") .. tostring(depth))
                    PrintChildren(child, address, depth + 1)
                end
                ::__continue52::
                i = i + 1
            end
        end
    end
    do
        local i = 0
        while i < #fixtures do
            do
                local fixture = fixtures[i + 1]
                local number = GetPatchedFixtureNumber(fixture)
                if number == nil then
                    goto __continue55
                end
                local children = GetObjectChildren(fixture)
                if #children == 0 then
                    goto __continue55
                end
                local name = GetPatchedFixtureName(fixture)
                Echo(((("[ABE] FIXTURE " .. tostring(number)) .. (name ~= nil and " " .. name or "")) .. " children=") .. tostring(#children))
                PrintChildren(
                    fixture,
                    tostring(number),
                    1
                )
                inspected = inspected + 1
            end
            ::__continue55::
            i = i + 1
        end
    end
    Echo(("[ABE] RAW HIERARCHY COMPLETE: " .. tostring(inspected)) .. " multi-instance fixtures")
    Echo("[ABE] =======================================")
end
function ____exports.DiscoverPatch()
    Echo("[ABE] =======================================")
    Echo("[ABE] DISCOVERY")
    Echo("[ABE] =======================================")
    local context = GetPatchContext()
    if context == nil then
        Echo("[ABE] DISCOVERY FAILED: patch context unavailable")
        return nil
    end
    local zones = LoadZones()
    local discoveredZones = {}
    local totalSubfixtures = 0
    do
        local i = 0
        while i < #zones do
            local discoveredZone = DiscoverZone(context.fixtures, zones[i + 1])
            discoveredZones[#discoveredZones + 1] = discoveredZone
            do
                local f = 0
                while f < #discoveredZone.fixtures do
                    totalSubfixtures = totalSubfixtures + discoveredZone.fixtures[f + 1].subfixtureCount
                    f = f + 1
                end
            end
            i = i + 1
        end
    end
    local result = {zones = discoveredZones, totalSubfixtures = totalSubfixtures}
    local validation = ValidateDiscovery(result)
    DebugValidation(validation)
    if not validation.valid then
        Echo("[ABE] PATCH VALIDATION: FAILED")
        return nil
    end
    Echo("[ABE] PATCH VALIDATION: OK")
    Echo("[ABE] DISCOVERY COMPLETE")
    do
        local i = 0
        while i < #discoveredZones do
            local zone = discoveredZones[i + 1]
            Echo(((((((("[ABE] " .. zone.zone.key) .. " ") .. zone.zone.name) .. " -> ") .. tostring(#zone.fixtures)) .. " fixtures / ") .. tostring(____exports.GetZoneSubfixtureCount(zone))) .. " cells")
            i = i + 1
        end
    end
    return result
end
return ____exports
 end,
["ABE_Showfile.Core.UI.Types"] = function(...) 
local ____exports = {}
return ____exports
 end,
["ABE_Showfile.Core.UI.Append"] = function(...) 
local ____exports = {}
function ____exports.AppendChild(parent, className)
    return parent:Append(className)
end
return ____exports
 end,
["ABE_Showfile.Core.UI.Builder"] = function(...) 
local ____exports = {}
local ____Append = require("ABE_Showfile.Core.UI.Append")
local AppendChild = ____Append.AppendChild
function ____exports.Append(parent, className)
    return AppendChild(parent, className)
end
function ____exports.SetText(object, text)
    object.Text = text
end
function ____exports.SetSize(object, width, height)
    object.W = width
    object.H = height
end
function ____exports.SetGrid(object, columns, rows)
    object.Columns = columns
    object.Rows = rows
end
return ____exports
 end,
["ABE_Showfile.Core.UI.Object"] = function(...) 
local ____exports = {}
function ____exports.DeleteObject(parent, child)
    local deletable = parent
    local indexable = child
    deletable:Delete(indexable:Index())
end
return ____exports
 end,
["ABE_Showfile.Core.ConfigUI"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringTrim = ____lualib.__TS__StringTrim
local ____exports = {}
local GetConfigHeight, GetPatchZoneName, GetResetSignalName, ResetZoneUI, CreateConfigWindow, configContext, signalTable, pluginComponent, CONFIG_WIDTH, CONFIG_TITLE_HEIGHT, CONFIG_ZONE_ROW_HEIGHT, CONFIG_BUTTON_ROW_HEIGHT
local ____Zones = require("ABE_Showfile.Core.Zones")
local LoadZones = ____Zones.LoadZones
local SetZoneName = ____Zones.SetZoneName
local ResetZoneName = ____Zones.ResetZoneName
local AddZone = ____Zones.AddZone
local RemoveLastZone = ____Zones.RemoveLastZone
local ____Patch = require("ABE_Showfile.Fixtures.Patch")
local GetPatchContext = ____Patch.GetPatchContext
local FindGroupingFixture = ____Patch.FindGroupingFixture
local GetPatchedFixtureName = ____Patch.GetPatchedFixtureName
local ____Builder = require("ABE_Showfile.Core.UI.Builder")
local Append = ____Builder.Append
local ____Object = require("ABE_Showfile.Core.UI.Object")
local DeleteObject = ____Object.DeleteObject
function GetConfigHeight(zoneCount)
    return CONFIG_TITLE_HEIGHT + zoneCount * CONFIG_ZONE_ROW_HEIGHT + CONFIG_BUTTON_ROW_HEIGHT + CONFIG_BUTTON_ROW_HEIGHT
end
function GetPatchZoneName(zone)
    local context = GetPatchContext()
    if context == nil then
        return nil
    end
    local grouping = FindGroupingFixture(context.fixtures, zone.start)
    if grouping == nil then
        return nil
    end
    return GetPatchedFixtureName(grouping)
end
function GetResetSignalName(zone)
    return "ResetZoneName_" .. zone.key
end
function ResetZoneUI(zone)
    if configContext == nil then
        return
    end
    ResetZoneName(zone)
    local patchName = GetPatchZoneName(zone)
    local inputIndex = zone.id - 1
    local input = configContext.inputs[inputIndex + 1]
    if patchName ~= nil then
        input.Content = patchName
        return
    end
    local zones = LoadZones()
    do
        local i = 0
        while i < #zones do
            if zones[i + 1].id == zone.id then
                input.Content = zones[i + 1].name
                return
            end
            i = i + 1
        end
    end
    input.Content = "ZONE " .. tostring(zone.id)
end
function CreateConfigWindow()
    local display = GetFocusDisplay()
    local screenOverlay = display.ScreenOverlay
    local zones = LoadZones()
    local baseInput = Append(screenOverlay, "BaseInput")
    baseInput.Name = "ABE_CONFIG"
    baseInput.W = CONFIG_WIDTH
    baseInput.H = GetConfigHeight(#zones)
    baseInput.Columns = 1
    baseInput.Rows = 2
    baseInput[1][1].SizePolicy = "Fixed"
    baseInput[1][1].Size = tostring(CONFIG_TITLE_HEIGHT)
    baseInput[1][2].SizePolicy = "Stretch"
    baseInput.AutoClose = "No"
    baseInput.CloseOnEscape = "Yes"
    local titleBar = Append(baseInput, "TitleBar")
    titleBar.Columns = 2
    titleBar.Rows = 1
    titleBar.Anchors = "0,0"
    local titleButton = Append(titleBar, "TitleButton")
    titleButton.Anchors = "0,0"
    titleButton.Text = "ABE CONFIG"
    local closeButton = Append(titleBar, "CloseButton")
    closeButton.Anchors = "1,0"
    closeButton.PluginComponent = pluginComponent
    closeButton.Clicked = "CloseConfigUI"
    local dialogFrame = Append(baseInput, "DialogFrame")
    dialogFrame.Anchors = {left = 0, right = 0, top = 1, bottom = 1}
    dialogFrame.Columns = 1
    dialogFrame.Rows = 1
    dialogFrame[1][1].SizePolicy = "Stretch"
    local grid = Append(dialogFrame, "UILayoutGrid")
    grid.Columns = 3
    grid.Rows = #zones + 2
    grid.Anchors = {left = 0, right = 0, top = 0, bottom = 0}
    local inputs = {}
    do
        local i = 0
        while i < #zones do
            local zone = zones[i + 1]
            local label = Append(grid, "UIObject")
            label.Anchors = "0," .. tostring(i)
            label.Text = zone.key
            label.TextAlignmentH = "Left"
            label.TextAlignmentV = "Centre"
            local input = Append(grid, "LineEdit")
            input.Anchors = "1," .. tostring(i)
            input.Content = zone.name
            input.Name = zone.key .. "_NameInput"
            inputs[#inputs + 1] = input
            local resetSignalName = GetResetSignalName(zone)
            signalTable[resetSignalName] = function()
                ResetZoneUI(zone)
            end
            local resetButton = Append(grid, "Button")
            resetButton.Anchors = "2," .. tostring(i)
            resetButton.Text = "PATCH NAME"
            resetButton.PluginComponent = pluginComponent
            resetButton.Clicked = resetSignalName
            i = i + 1
        end
    end
    local addButtonRow = #zones
    local addButton = Append(grid, "Button")
    addButton.Anchors = "0," .. tostring(addButtonRow)
    addButton.Text = "+ ADD ZONE"
    addButton.PluginComponent = pluginComponent
    addButton.Clicked = "AddZone"
    local removeButton = Append(grid, "Button")
    removeButton.Anchors = "1," .. tostring(addButtonRow)
    removeButton.Text = "- REMOVE LAST"
    removeButton.PluginComponent = pluginComponent
    removeButton.Clicked = "RemoveZone"
    local saveButtonRow = #zones + 1
    local saveButton = Append(grid, "Button")
    saveButton.Anchors = "0," .. tostring(saveButtonRow)
    saveButton.Text = "SAVE"
    saveButton.PluginComponent = pluginComponent
    saveButton.Clicked = "SaveConfigUI"
    local cancelButton = Append(grid, "Button")
    cancelButton.Anchors = "1," .. tostring(saveButtonRow)
    cancelButton.Text = "CANCEL"
    cancelButton.PluginComponent = pluginComponent
    cancelButton.Clicked = "CancelConfigUI"
    local context = {
        display = display,
        parent = screenOverlay,
        window = baseInput,
        inputs = inputs,
        zones = zones
    }
    configContext = context
    return context
end
function ____exports.ShowConfigUI()
    if configContext ~= nil then
        return
    end
    CreateConfigWindow()
end
function ____exports.SaveConfigUI()
    if configContext == nil then
        return
    end
    do
        local i = 0
        while i < #configContext.zones do
            local zone = configContext.zones[i + 1]
            local input = configContext.inputs[i + 1]
            local value = input.Content
            if type(value) == "string" and #__TS__StringTrim(value) > 0 then
                SetZoneName(zone, value)
            end
            i = i + 1
        end
    end
    local parent = configContext.parent
    local window = configContext.window
    DeleteObject(parent, window)
    configContext = nil
end
function ____exports.AddZoneUI()
    if configContext == nil then
        return
    end
    ____exports.SaveConfigUI()
    AddZone()
    ____exports.ShowConfigUI()
end
function ____exports.RemoveZoneUI()
    if configContext == nil then
        return
    end
    ____exports.SaveConfigUI()
    RemoveLastZone()
    ____exports.ShowConfigUI()
end
function ____exports.CloseConfigUI()
    if configContext == nil then
        return
    end
    local parent = configContext.parent
    local window = configContext.window
    DeleteObject(parent, window)
    configContext = nil
end
configContext = nil
signalTable = nil
pluginComponent = nil
CONFIG_WIDTH = 700
CONFIG_TITLE_HEIGHT = 60
CONFIG_ZONE_ROW_HEIGHT = 45
CONFIG_BUTTON_ROW_HEIGHT = 50
function ____exports.SetupConfigCallbacks(____table, component)
    signalTable = ____table
    pluginComponent = component
    signalTable.SaveConfigUI = function()
        ____exports.SaveConfigUI()
    end
    signalTable.CancelConfigUI = function()
        ____exports.CloseConfigUI()
    end
    signalTable.CloseConfigUI = function()
        ____exports.CloseConfigUI()
    end
    signalTable.AddZone = function()
        ____exports.AddZoneUI()
    end
    signalTable.RemoveZone = function()
        ____exports.RemoveZoneUI()
    end
end
return ____exports
 end,
["ABE_Showfile.Groups.Types"] = function(...) 
local ____exports = {}
return ____exports
 end,
["ABE_Showfile.Groups.Numbers"] = function(...) 
local ____exports = {}
____exports.GROUP_ROLE_ALL = 0
____exports.GROUP_ROLE_GRID = 1
____exports.GROUP_ROLE_LINEAR = 2
____exports.GROUP_ROLE_MASTER = 3
____exports.GROUP_ROLE_ODD = 4
____exports.GROUP_ROLE_EVEN = 5
____exports.GROUP_ROLE_FIX_ODD = 6
____exports.GROUP_ROLE_FIX_EVEN = 7
____exports.GROUP_DOMAIN_START = 10
____exports.GROUP_DOMAIN_STRIDE = 3
____exports.GROUP_DOMAIN_ODDEVEN_START = 20
____exports.GROUP_DOMAIN_ODDEVEN_STRIDE = 2
____exports.GROUP_POSITION_START = 100
function ____exports.GetZoneGroupNumber(zone, roleOffset)
    return zone.start + roleOffset
end
function ____exports.GetDomainGroupNumber(zone, domainIndex, roleOffset)
    if roleOffset == nil then
        roleOffset = 0
    end
    return zone.start + ____exports.GROUP_DOMAIN_START + domainIndex * ____exports.GROUP_DOMAIN_STRIDE + roleOffset
end
function ____exports.GetDomainOddEvenGroupNumber(zone, domainIndex, roleOffset)
    if roleOffset == nil then
        roleOffset = 0
    end
    return zone.start + ____exports.GROUP_DOMAIN_ODDEVEN_START + domainIndex * ____exports.GROUP_DOMAIN_ODDEVEN_STRIDE + roleOffset
end
function ____exports.GetPositionGroupNumber(zone, positionGroupIndex)
    return zone.start + ____exports.GROUP_POSITION_START + positionGroupIndex
end
return ____exports
 end,
["ABE_Showfile.Groups.PositionGroups"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringCharAt = ____lualib.__TS__StringCharAt
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Groups.Numbers")
local GetPositionGroupNumber = ____Numbers.GetPositionGroupNumber
local function EscapeCommandString(value)
    local result = ""
    do
        local i = 0
        while i < #value do
            local character = __TS__StringCharAt(value, i)
            if character == "\\" then
                result = result .. "\\\\"
            elseif character == "\"" then
                result = result .. "\\\""
            else
                result = result .. character
            end
            i = i + 1
        end
    end
    return result
end
local function GetMasterGroupForZone(groups, zoneId)
    do
        local i = 0
        while i < #groups do
            if groups[i + 1].zone.id == zoneId and groups[i + 1].role == "MASTER" then
                return groups[i + 1]
            end
            i = i + 1
        end
    end
    return nil
end
local function GetMasterFixtures(master, requested)
    local result = {}
    do
        local i = 0
        while i < #requested do
            do
                local f = 0
                while f < #master.fixtures do
                    if master.fixtures[f + 1].number == requested[i + 1] then
                        result[#result + 1] = master.fixtures[f + 1]
                        break
                    end
                    f = f + 1
                end
            end
            i = i + 1
        end
    end
    return result
end
local function BuildSelection(fixtures)
    local parts = {}
    do
        local i = 0
        while i < #fixtures do
            parts[#parts + 1] = tostring(fixtures[i + 1].number)
            i = i + 1
        end
    end
    if #parts == 0 then
        return ""
    end
    return "Fixture " .. table.concat(parts, " + ")
end
local function StorePositionGroup(zone, entry, fixtures)
    if not entry.enabled or #fixtures == 0 then
        return nil
    end
    local number = GetPositionGroupNumber(zone, entry.index)
    local group = {
        number = number,
        name = entry.name,
        zone = zone,
        fixtures = fixtures,
        role = "POSITION",
        positionGroupIndex = entry.index
    }
    local selection = BuildSelection(fixtures)
    if #selection == 0 then
        return nil
    end
    Echo((((("[ABE] Building position group " .. tostring(number)) .. " ") .. group.name) .. " -> ") .. selection)
    Cmd("ClearAll")
    Cmd(selection)
    Cmd(((("Store Group " .. tostring(number)) .. " \"") .. EscapeCommandString(group.name)) .. "\" /Overwrite")
    Cmd("ClearAll")
    return group
end
function ____exports.BuildPositionGroups(discovery, entries, groups)
    local result = {}
    do
        local z = 0
        while z < #discovery.zones do
            do
                local discoveredZone = discovery.zones[z + 1]
                local master = GetMasterGroupForZone(groups, discoveredZone.zone.id)
                if master == nil then
                    Echo("[ABE] POSITION GROUPS -> missing MASTER for " .. discoveredZone.zone.key)
                    goto __continue27
                end
                do
                    local i = 0
                    while i < #entries do
                        do
                            local entry = entries[i + 1]
                            if entry.zoneId ~= discoveredZone.zone.id then
                                goto __continue30
                            end
                            local fixtures = GetMasterFixtures(master, entry.fixtureNumbers)
                            local group = StorePositionGroup(discoveredZone.zone, entry, fixtures)
                            if group ~= nil then
                                result[#result + 1] = group
                            end
                        end
                        ::__continue30::
                        i = i + 1
                    end
                end
            end
            ::__continue27::
            z = z + 1
        end
    end
    return result
end
function ____exports.GetPositionGroupsForZone(entries, zoneId)
    local result = {}
    do
        local i = 0
        while i < #entries do
            if entries[i + 1].zoneId == zoneId then
                result[#result + 1] = entries[i + 1]
            end
            i = i + 1
        end
    end
    return result
end
return ____exports
 end,
["ABE_Showfile.Groups.Config"] = function(...) 
local ____exports = {}
local activeConfig = nil
function ____exports.SetGroupBuildConfig(config)
    activeConfig = config
end
function ____exports.GetGroupBuildConfig()
    return activeConfig
end
function ____exports.GetGroupConfigKey(zoneId, role, domain)
    if domain ~= nil then
        return (((tostring(zoneId) .. ":") .. role) .. ":") .. tostring(domain)
    end
    return (tostring(zoneId) .. ":") .. role
end
function ____exports.IsGroupEnabled(zoneId, role, domain)
    if activeConfig == nil then
        return true
    end
    local key = ____exports.GetGroupConfigKey(zoneId, role, domain)
    do
        local i = 0
        while i < #activeConfig.entries do
            if activeConfig.entries[i + 1].key == key then
                return activeConfig.entries[i + 1].enabled
            end
            i = i + 1
        end
    end
    return false
end
function ____exports.ResolveGroupName(zoneId, role, fallback, domain)
    if activeConfig == nil then
        return fallback
    end
    local key = ____exports.GetGroupConfigKey(zoneId, role, domain)
    do
        local i = 0
        while i < #activeConfig.entries do
            if activeConfig.entries[i + 1].key == key then
                return activeConfig.entries[i + 1].name
            end
            i = i + 1
        end
    end
    return fallback
end
function ____exports.CreateDefaultGroupBuildConfig(discovery)
    local entries = {}
    local positionGroups = {}
    local function add(zoneId, role, name, domain)
        entries[#entries + 1] = {
            key = ____exports.GetGroupConfigKey(zoneId, role, domain),
            zoneId = zoneId,
            role = role,
            domain = domain,
            enabled = true,
            name = name
        }
    end
    local function addPositionGroupSlots(zoneId)
        do
            local index = 0
            while index < 4 do
                positionGroups[#positionGroups + 1] = {
                    key = (tostring(zoneId) .. ":POSITION:") .. tostring(index),
                    zoneId = zoneId,
                    index = index,
                    enabled = false,
                    name = "POSITION " .. tostring(index + 1),
                    fixtureNumbers = {}
                }
                index = index + 1
            end
        end
    end
    do
        local i = 0
        while i < #discovery.zones do
            do
                local zone = discovery.zones[i + 1].zone
                local fixtures = discovery.zones[i + 1].fixtures
                if #fixtures == 0 then
                    goto __continue22
                end
                local hierarchical = false
                local domainKeys = {}
                do
                    local f = 0
                    while f < #fixtures do
                        local profile = fixtures[f + 1].profile
                        if profile.hierarchical then
                            hierarchical = true
                        end
                        do
                            local d = 0
                            while d < #profile.domainKeys do
                                local key = profile.domainKeys[d + 1]
                                local exists = false
                                do
                                    local x = 0
                                    while x < #domainKeys do
                                        if domainKeys[x + 1] == key then
                                            exists = true
                                        end
                                        x = x + 1
                                    end
                                end
                                if not exists then
                                    domainKeys[#domainKeys + 1] = key
                                end
                                d = d + 1
                            end
                        end
                        f = f + 1
                    end
                end
                add(zone.id, "ALL", zone.name .. " ALL")
                if not hierarchical then
                    add(zone.id, "GRID", zone.name .. " GRID")
                    add(zone.id, "LINEAR", zone.name .. " LINEAR")
                end
                add(zone.id, "MASTER", zone.name .. " MASTER")
                add(zone.id, "ODD", zone.name .. " ODD")
                add(zone.id, "EVEN", zone.name .. " EVEN")
                add(zone.id, "FIX_ODD", zone.name .. " FIX ODD")
                add(zone.id, "FIX_EVEN", zone.name .. " FIX EVEN")
                addPositionGroupSlots(zone.id)
                do
                    local d = 0
                    while d < #domainKeys do
                        local domain = d + 1
                        add(
                            zone.id,
                            "DOMAIN_MASTER",
                            ((zone.name .. " DOMAIN ") .. tostring(domain)) .. " MASTER",
                            domain
                        )
                        add(
                            zone.id,
                            "GRID",
                            ((zone.name .. " DOMAIN ") .. tostring(domain)) .. " GRID",
                            domain
                        )
                        add(
                            zone.id,
                            "LINEAR",
                            ((zone.name .. " DOMAIN ") .. tostring(domain)) .. " LINEAR",
                            domain
                        )
                        add(
                            zone.id,
                            "ODD",
                            ((zone.name .. " DOMAIN ") .. tostring(domain)) .. " ODD",
                            domain
                        )
                        add(
                            zone.id,
                            "EVEN",
                            ((zone.name .. " DOMAIN ") .. tostring(domain)) .. " EVEN",
                            domain
                        )
                        d = d + 1
                    end
                end
            end
            ::__continue22::
            i = i + 1
        end
    end
    return {entries = entries, positionGroups = positionGroups}
end
return ____exports
 end,
["ABE_Showfile.Groups.ConfigUI"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__ArrayIndexOf = ____lualib.__TS__ArrayIndexOf
local __TS__StringSplit = ____lualib.__TS__StringSplit
local __TS__StringTrim = ____lualib.__TS__StringTrim
local __TS__Number = ____lualib.__TS__Number
local __TS__NumberIsNaN = ____lualib.__TS__NumberIsNaN
local __TS__StringPadStart = ____lualib.__TS__StringPadStart
local ____exports = {}
local RoleLabel, UpdateToggle, UpdatePositionToggle, ClearPage, ShowZonePage, ShowZoneSelector, context, signalTable, pluginComponent
local ____Builder = require("ABE_Showfile.Core.UI.Builder")
local Append = ____Builder.Append
local ____Object = require("ABE_Showfile.Core.UI.Object")
local DeleteObject = ____Object.DeleteObject
local ____Config = require("ABE_Showfile.Groups.Config")
local CreateDefaultGroupBuildConfig = ____Config.CreateDefaultGroupBuildConfig
local SetGroupBuildConfig = ____Config.SetGroupBuildConfig
function RoleLabel(entry)
    if entry.domain ~= nil then
        return (("DOMAIN " .. tostring(entry.domain)) .. "  ") .. entry.role
    end
    return entry.role
end
function UpdateToggle(index)
    if context == nil then
        return
    end
    local entry = context.config.entries[index + 1]
    entry.enabled = not entry.enabled
    local localIndex = __TS__ArrayIndexOf(context.nameInputIndices, index)
    if localIndex >= 0 and localIndex < #context.toggleButtons then
        context.toggleButtons[localIndex + 1].Text = entry.enabled and "ON" or "OFF"
    end
end
function UpdatePositionToggle(index)
    if context == nil then
        return
    end
    local entry = context.config.positionGroups[index + 1]
    entry.enabled = not entry.enabled
    local localIndex = __TS__ArrayIndexOf(context.positionIndices, index)
    if localIndex >= 0 and localIndex < #context.positionToggleButtons then
        context.positionToggleButtons[localIndex + 1].Text = entry.enabled and "ON" or "OFF"
    end
end
function ClearPage()
    if context == nil then
        return
    end
    if context.page == nil then
        return
    end
    local page = context.page
    DeleteObject(context.window, page)
    context.page = nil
    context.nameInputs = {}
    context.nameInputIndices = {}
    context.toggleButtons = {}
    context.positionNameInputs = {}
    context.positionFixtureInputs = {}
    context.positionToggleButtons = {}
    context.positionIndices = {}
end
function ShowZonePage(zoneId)
    if context == nil then
        return
    end
    ClearPage()
    context.currentZoneId = zoneId
    local frame = Append(context.window, "DialogFrame")
    frame.Anchors = {left = 0, right = 0, top = 1, bottom = 1}
    frame.Columns = 1
    frame.Rows = 1
    frame[1][1].SizePolicy = "Stretch"
    local scrollContainer = Append(frame, "ScrollContainer")
    scrollContainer.Anchors = {left = 0, right = 0, top = 0, bottom = 0}
    local scrollBox = Append(scrollContainer, "ScrollBox")
    scrollBox.Anchors = {left = 0, right = 0, top = 0, bottom = 0}
    local entries = {}
    do
        local i = 0
        while i < #context.config.entries do
            if context.config.entries[i + 1].zoneId == zoneId then
                entries[#entries + 1] = i
            end
            i = i + 1
        end
    end
    local positionEntries = {}
    do
        local i = 0
        while i < #context.config.positionGroups do
            if context.config.positionGroups[i + 1].zoneId == zoneId then
                positionEntries[#positionEntries + 1] = i
            end
            i = i + 1
        end
    end
    local sectionRows = 1 + #entries + 1 + 1 + #positionEntries + 1 + 1
    local grid = Append(scrollBox, "UILayoutGrid")
    grid.Columns = 3
    grid.Rows = sectionRows
    grid.Anchors = {left = 0, right = 0, top = 0, bottom = 0}
    local groupHeader = Append(grid, "UIObject")
    groupHeader.Anchors = "0,0"
    groupHeader.Text = "GROUP"
    local enabledHeader = Append(grid, "UIObject")
    enabledHeader.Anchors = "1,0"
    enabledHeader.Text = "BUILD"
    local nameHeader = Append(grid, "UIObject")
    nameHeader.Anchors = "2,0"
    nameHeader.Text = "NAME"
    local nameInputs = {}
    local nameInputIndices = {}
    local toggleButtons = {}
    do
        local i = 0
        while i < #entries do
            local configIndex = entries[i + 1]
            local entry = context.config.entries[configIndex + 1]
            local row = i + 1
            local roleLabel = Append(grid, "UIObject")
            roleLabel.Anchors = "0," .. tostring(row)
            roleLabel.Text = RoleLabel(entry)
            local toggle = Append(grid, "Button")
            toggle.Anchors = "1," .. tostring(row)
            toggle.Text = entry.enabled and "ON" or "OFF"
            toggle.PluginComponent = pluginComponent
            local signalName = "ABE_GroupToggle_" .. tostring(configIndex)
            signalTable[signalName] = function()
                UpdateToggle(configIndex)
            end
            toggle.Clicked = signalName
            toggleButtons[#toggleButtons + 1] = toggle
            local input = Append(grid, "LineEdit")
            input.Anchors = "2," .. tostring(row)
            input.Content = entry.name
            nameInputs[#nameInputs + 1] = input
            nameInputIndices[#nameInputIndices + 1] = configIndex
            i = i + 1
        end
    end
    local row = #entries + 1
    local positionSection = Append(grid, "UIObject")
    positionSection.Anchors = "0," .. tostring(row)
    positionSection.Text = "POSITION GROUPS (custom fixture subsets)"
    row = row + 1
    local positionNameHeader = Append(grid, "UIObject")
    positionNameHeader.Anchors = "0," .. tostring(row)
    positionNameHeader.Text = "POSITION NAME"
    local positionFixtureHeader = Append(grid, "UIObject")
    positionFixtureHeader.Anchors = "1," .. tostring(row)
    positionFixtureHeader.Text = "FIXTURES"
    local positionBuildHeader = Append(grid, "UIObject")
    positionBuildHeader.Anchors = "2," .. tostring(row)
    positionBuildHeader.Text = "BUILD"
    row = row + 1
    local positionNameInputs = {}
    local positionFixtureInputs = {}
    local positionToggleButtons = {}
    local positionIndices = {}
    do
        local i = 0
        while i < #positionEntries do
            local index = positionEntries[i + 1]
            local entry = context.config.positionGroups[index + 1]
            local nameInput = Append(grid, "LineEdit")
            nameInput.Anchors = "0," .. tostring(row)
            nameInput.Content = entry.name
            positionNameInputs[#positionNameInputs + 1] = nameInput
            local fixtureInput = Append(grid, "LineEdit")
            fixtureInput.Anchors = "1," .. tostring(row)
            fixtureInput.Content = #entry.fixtureNumbers > 0 and table.concat(entry.fixtureNumbers, " + ") or "e.g. 1001 + 1003"
            positionFixtureInputs[#positionFixtureInputs + 1] = fixtureInput
            local toggle = Append(grid, "Button")
            toggle.Anchors = "2," .. tostring(row)
            toggle.Text = entry.enabled and "ON" or "OFF"
            toggle.PluginComponent = pluginComponent
            local signalName = "ABE_PositionGroupToggle_" .. tostring(index)
            signalTable[signalName] = function()
                UpdatePositionToggle(index)
            end
            toggle.Clicked = signalName
            positionToggleButtons[#positionToggleButtons + 1] = toggle
            positionIndices[#positionIndices + 1] = index
            row = row + 1
            i = i + 1
        end
    end
    local actionRow = row
    local backButton = Append(grid, "Button")
    backButton.Anchors = "0," .. tostring(actionRow)
    backButton.Text = "< BACK"
    backButton.PluginComponent = pluginComponent
    backButton.Clicked = "ABE_GroupConfigBack"
    local createButton = Append(grid, "Button")
    createButton.Anchors = "1," .. tostring(actionRow)
    createButton.Text = "CREATE GROUPS"
    createButton.PluginComponent = pluginComponent
    createButton.Clicked = "ABE_GroupConfigCreate"
    local cancelButton = Append(grid, "Button")
    cancelButton.Anchors = "2," .. tostring(actionRow)
    cancelButton.Text = "CANCEL"
    cancelButton.PluginComponent = pluginComponent
    cancelButton.Clicked = "ABE_GroupConfigCancel"
    context.page = frame
    context.nameInputs = nameInputs
    context.nameInputIndices = nameInputIndices
    context.toggleButtons = toggleButtons
    context.positionNameInputs = positionNameInputs
    context.positionFixtureInputs = positionFixtureInputs
    context.positionToggleButtons = positionToggleButtons
    context.positionIndices = positionIndices
end
function ShowZoneSelector()
    if context == nil then
        return
    end
    ClearPage()
    context.currentZoneId = nil
    local frame = Append(context.window, "DialogFrame")
    frame.Anchors = {left = 0, right = 0, top = 1, bottom = 1}
    frame.Columns = 1
    frame.Rows = 1
    frame[1][1].SizePolicy = "Stretch"
    local scrollContainer = Append(frame, "ScrollContainer")
    scrollContainer.Anchors = {left = 0, right = 0, top = 0, bottom = 0}
    local scrollBox = Append(scrollContainer, "ScrollBox")
    scrollBox.Anchors = {left = 0, right = 0, top = 0, bottom = 0}
    local zones = context.discovery.zones
    local grid = Append(scrollBox, "UILayoutGrid")
    grid.Columns = 1
    grid.Rows = #zones + 1
    grid.Anchors = {left = 0, right = 0, top = 0, bottom = 0}
    local header = Append(grid, "UIObject")
    header.Anchors = "0,0"
    header.Text = "SELECT FIXTURE TYPE"
    do
        local i = 0
        while i < #zones do
            local zone = zones[i + 1].zone
            local button = Append(grid, "Button")
            button.Anchors = "0," .. tostring(i + 1)
            button.Text = ((("Z" .. __TS__StringPadStart(
                tostring(zone.id),
                2,
                "0"
            )) .. "   ") .. zone.name) .. "   >"
            button.PluginComponent = pluginComponent
            local signalName = "ABE_GroupConfigZone_" .. tostring(zone.id)
            signalTable[signalName] = function()
                ShowZonePage(zone.id)
            end
            button.Clicked = signalName
            i = i + 1
        end
    end
    context.page = frame
end
context = nil
signalTable = nil
pluginComponent = nil
local WIDTH = 1200
local HEIGHT = 900
local TITLE_HEIGHT = 70
local function ParseFixtureNumbers(value)
    local result = {}
    local normalized = table.concat(
        __TS__StringSplit(value, ","),
        "+"
    )
    local parts = __TS__StringSplit(normalized, "+")
    do
        local i = 0
        while i < #parts do
            local number = __TS__Number(__TS__StringTrim(parts[i + 1]))
            if not __TS__NumberIsNaN(__TS__Number(number)) and number > 0 and number % 1 == 0 then
                local exists = false
                do
                    local j = 0
                    while j < #result do
                        if result[j + 1] == number then
                            exists = true
                        end
                        j = j + 1
                    end
                end
                if not exists then
                    result[#result + 1] = number
                end
            end
            i = i + 1
        end
    end
    return result
end
local function SaveAndBuild()
    if context == nil then
        return
    end
    if context.currentZoneId == nil then
        return
    end
    local zoneId = context.currentZoneId
    do
        local i = 0
        while i < #context.nameInputs do
            local value = context.nameInputs[i + 1].Content
            local configIndex = context.nameInputIndices[i + 1]
            if type(value) == "string" and #__TS__StringTrim(value) > 0 then
                context.config.entries[configIndex + 1].name = value
            end
            i = i + 1
        end
    end
    do
        local i = 0
        while i < #context.positionNameInputs do
            local index = context.positionIndices[i + 1]
            local nameValue = context.positionNameInputs[i + 1].Content
            local fixtureValue = context.positionFixtureInputs[i + 1].Content
            if type(nameValue) == "string" and #__TS__StringTrim(nameValue) > 0 then
                context.config.positionGroups[index + 1].name = nameValue
            end
            if type(fixtureValue) == "string" then
                context.config.positionGroups[index + 1].fixtureNumbers = ParseFixtureNumbers(fixtureValue)
            end
            i = i + 1
        end
    end
    local config = context.config
    local callback = context.onConfirm
    SetGroupBuildConfig(config)
    callback(config, zoneId)
    ShowZoneSelector()
end
local function Cancel()
    if context == nil then
        return
    end
    local parent = context.parent
    local window = context.window
    DeleteObject(parent, window)
    context = nil
end
function ____exports.SetupGroupConfigCallbacks(____table, component)
    signalTable = ____table
    pluginComponent = component
    signalTable.ABE_GroupConfigCreate = function()
        SaveAndBuild()
    end
    signalTable.ABE_GroupConfigCancel = function()
        Cancel()
    end
    signalTable.ABE_GroupConfigBack = function()
        ShowZoneSelector()
    end
end
function ____exports.ShowGroupConfigUI(discovery, onConfirm)
    if context ~= nil then
        return
    end
    local display = GetFocusDisplay()
    local screenOverlay = display.ScreenOverlay
    local config = CreateDefaultGroupBuildConfig(discovery)
    local base = Append(screenOverlay, "BaseInput")
    base.Name = "ABE_GROUP_CONFIG"
    base.W = WIDTH
    base.H = HEIGHT
    base.Columns = 1
    base.Rows = 2
    base[1][1].SizePolicy = "Fixed"
    base[1][1].Size = tostring(TITLE_HEIGHT)
    base[1][2].SizePolicy = "Stretch"
    base.AutoClose = "No"
    base.CloseOnEscape = "Yes"
    local title = Append(base, "TitleBar")
    title.Columns = 2
    title.Rows = 1
    title.Anchors = "0,0"
    local titleButton = Append(title, "TitleButton")
    titleButton.Anchors = "0,0"
    titleButton.Text = "ABE GROUP SETUP"
    local closeButton = Append(title, "CloseButton")
    closeButton.Anchors = "1,0"
    closeButton.PluginComponent = pluginComponent
    closeButton.Clicked = "ABE_GroupConfigCancel"
    context = {
        parent = screenOverlay,
        window = base,
        page = nil,
        config = config,
        discovery = discovery,
        nameInputs = {},
        nameInputIndices = {},
        toggleButtons = {},
        positionNameInputs = {},
        positionFixtureInputs = {},
        positionToggleButtons = {},
        positionIndices = {},
        currentZoneId = nil,
        onConfirm = onConfirm
    }
    ShowZoneSelector()
end
return ____exports
 end,
["ABE_Showfile.Groups.Manager"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringCharAt = ____lualib.__TS__StringCharAt
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Groups.Numbers")
local GROUP_ROLE_ALL = ____Numbers.GROUP_ROLE_ALL
local GROUP_ROLE_GRID = ____Numbers.GROUP_ROLE_GRID
local GROUP_ROLE_LINEAR = ____Numbers.GROUP_ROLE_LINEAR
local GROUP_ROLE_MASTER = ____Numbers.GROUP_ROLE_MASTER
local GROUP_ROLE_ODD = ____Numbers.GROUP_ROLE_ODD
local GROUP_ROLE_EVEN = ____Numbers.GROUP_ROLE_EVEN
local GROUP_ROLE_FIX_ODD = ____Numbers.GROUP_ROLE_FIX_ODD
local GROUP_ROLE_FIX_EVEN = ____Numbers.GROUP_ROLE_FIX_EVEN
local GetZoneGroupNumber = ____Numbers.GetZoneGroupNumber
local GetDomainGroupNumber = ____Numbers.GetDomainGroupNumber
local GetDomainOddEvenGroupNumber = ____Numbers.GetDomainOddEvenGroupNumber
local ____Config = require("ABE_Showfile.Groups.Config")
local IsGroupEnabled = ____Config.IsGroupEnabled
local ResolveGroupName = ____Config.ResolveGroupName
local function EscapeCommandString(value)
    local result = ""
    do
        local i = 0
        while i < #value do
            local character = __TS__StringCharAt(value, i)
            if character == "\\" then
                result = result .. "\\\\"
            elseif character == "\"" then
                result = result .. "\\\""
            else
                result = result .. character
            end
            i = i + 1
        end
    end
    return result
end
local function StoreGroup(group, selection, grid)
    if not IsGroupEnabled(group.zone.id, group.role, group.domain) then
        Echo("[ABE] Group disabled -> " .. group.name)
        return false
    end
    group.name = ResolveGroupName(group.zone.id, group.role, group.name, group.domain)
    if #selection == 0 then
        Echo(((("[ABE] " .. group.zone.key) .. " group ") .. group.name) .. " skipped: empty selection.")
        return false
    end
    Echo((((("[ABE] Building Group " .. tostring(group.number)) .. " ") .. group.name) .. " -> selection: ") .. selection)
    Cmd("ClearAll")
    if grid ~= nil and #grid > 0 then
        Echo("[ABE] Selection Grid -> " .. grid)
        Cmd(grid)
    end
    Cmd(selection)
    Cmd(((("Store Group " .. tostring(group.number)) .. " \"") .. EscapeCommandString(group.name)) .. "\" /Overwrite")
    Cmd("ClearAll")
    return true
end
local function GetMainFixtureSelection(fixtures)
    local parts = {}
    do
        local i = 0
        while i < #fixtures do
            parts[#parts + 1] = tostring(fixtures[i + 1].number)
            i = i + 1
        end
    end
    return #parts > 0 and "Fixture " .. table.concat(parts, " + ") or ""
end
local function GetAddressSelection(addresses)
    local parts = {}
    do
        local i = 0
        while i < #addresses do
            if #addresses[i + 1] > 0 then
                parts[#parts + 1] = "Fixture " .. addresses[i + 1]
            end
            i = i + 1
        end
    end
    return table.concat(parts, " ")
end
local function IsPixelFixture(fixture)
    return fixture.profile.multiInstance
end
local function GetLeafAddresses(fixture)
    return fixture.profile.leafAddresses
end
local function IsHierarchicalPixelFixture(fixture)
    return fixture.profile.hierarchical
end
local function GetFixtureDomainKeys(fixture)
    return fixture.profile.domainKeys
end
local function GetDomainMasterAddress(fixture, key)
    do
        local i = 0
        while i < #fixture.profile.domains do
            if fixture.profile.domains[i + 1].key == key then
                return fixture.profile.domains[i + 1].masterAddress
            end
            i = i + 1
        end
    end
    return ""
end
local function GetDomainLeafCount(fixture, key)
    do
        local i = 0
        while i < #fixture.profile.domains do
            if fixture.profile.domains[i + 1].key == key then
                return fixture.profile.domains[i + 1].leafCount
            end
            i = i + 1
        end
    end
    return 0
end
local function GetDomainLeafAddresses(fixture, key)
    do
        local i = 0
        while i < #fixture.profile.domains do
            if fixture.profile.domains[i + 1].key == key then
                return fixture.profile.domains[i + 1].leafAddresses
            end
            i = i + 1
        end
    end
    return {}
end
local function GetDomainKeys(fixtures)
    local keys = {}
    do
        local i = 0
        while i < #fixtures do
            do
                if not IsPixelFixture(fixtures[i + 1]) then
                    goto __continue37
                end
                local fixtureKeys = GetFixtureDomainKeys(fixtures[i + 1])
                do
                    local k = 0
                    while k < #fixtureKeys do
                        do
                            local key = fixtureKeys[k + 1]
                            if key == "ROOT" then
                                goto __continue40
                            end
                            local exists = false
                            do
                                local j = 0
                                while j < #keys do
                                    if keys[j + 1] == key then
                                        exists = true
                                    end
                                    j = j + 1
                                end
                            end
                            if not exists then
                                keys[#keys + 1] = key
                            end
                        end
                        ::__continue40::
                        k = k + 1
                    end
                end
            end
            ::__continue37::
            i = i + 1
        end
    end
    return keys
end
local function GetDomainLinearSelection(fixtures, key)
    local parts = {}
    do
        local i = 0
        while i < #fixtures do
            do
                local fixture = fixtures[i + 1]
                local maxLeaf = GetDomainLeafCount(fixture, key)
                if maxLeaf <= 0 then
                    goto __continue48
                end
                parts[#parts + 1] = (((("Fixture " .. tostring(fixture.number)) .. ".") .. key) .. ".1 Thru ") .. tostring(maxLeaf)
            end
            ::__continue48::
            i = i + 1
        end
    end
    return table.concat(parts, " ")
end
local function GetDomainGridSelection(fixtures, key)
    local first = #fixtures > 0 and fixtures[1].number or 0
    local last = #fixtures > 0 and fixtures[#fixtures].number or 0
    local maxLeaf = 0
    do
        local i = 0
        while i < #fixtures do
            local count = GetDomainLeafCount(fixtures[i + 1], key)
            if count > maxLeaf then
                maxLeaf = count
            end
            i = i + 1
        end
    end
    if first == 0 or maxLeaf == 0 then
        return ""
    end
    return (((((("Fixture " .. tostring(first)) .. " Thru ") .. tostring(last)) .. ".") .. key) .. ".1 Thru ") .. tostring(maxLeaf)
end
local function GetDomainGridCommand(fixtures, key)
    if #fixtures == 0 then
        return ""
    end
    local maxLeaf = 0
    do
        local i = 0
        while i < #fixtures do
            local count = GetDomainLeafCount(fixtures[i + 1], key)
            if count > maxLeaf then
                maxLeaf = count
            end
            i = i + 1
        end
    end
    if maxLeaf == 0 then
        return ""
    end
    return (("Grid 0/0 Thru " .. tostring(#fixtures - 1)) .. "/") .. tostring(maxLeaf - 1)
end
local function GetPixelGridAddresses(fixtures)
    local leaves = {}
    local maxLeaves = 0
    do
        local i = 0
        while i < #fixtures do
            local fixtureLeaves = GetLeafAddresses(fixtures[i + 1])
            leaves[#leaves + 1] = fixtureLeaves
            if #fixtureLeaves > maxLeaves then
                maxLeaves = #fixtureLeaves
            end
            i = i + 1
        end
    end
    local addresses = {}
    do
        local pixel = 0
        while pixel < maxLeaves do
            do
                local fixture = 0
                while fixture < #leaves do
                    if pixel < #leaves[fixture + 1] then
                        addresses[#addresses + 1] = leaves[fixture + 1][pixel + 1]
                    end
                    fixture = fixture + 1
                end
            end
            pixel = pixel + 1
        end
    end
    return addresses
end
local function GetPixelLinearAddresses(fixtures)
    local addresses = {}
    do
        local i = 0
        while i < #fixtures do
            local fixtureLeaves = GetLeafAddresses(fixtures[i + 1])
            do
                local j = 0
                while j < #fixtureLeaves do
                    addresses[#addresses + 1] = fixtureLeaves[j + 1]
                    j = j + 1
                end
            end
            i = i + 1
        end
    end
    return addresses
end
local function GetOddEvenAddresses(fixtures, odd)
    local addresses = {}
    local order = 0
    do
        local i = 0
        while i < #fixtures do
            local fixture = fixtures[i + 1]
            if IsPixelFixture(fixture) then
                local leaves = GetLeafAddresses(fixture)
                do
                    local j = 0
                    while j < #leaves do
                        if order % 2 == 0 == odd then
                            addresses[#addresses + 1] = leaves[j + 1]
                        end
                        order = order + 1
                        j = j + 1
                    end
                end
            else
                if order % 2 == 0 == odd then
                    addresses[#addresses + 1] = tostring(fixture.number)
                end
                order = order + 1
            end
            i = i + 1
        end
    end
    return addresses
end
local function GetFixOddEvenFixtures(fixtures, odd)
    local result = {}
    do
        local i = 0
        while i < #fixtures do
            if i % 2 == 0 == odd then
                result[#result + 1] = fixtures[i + 1]
            end
            i = i + 1
        end
    end
    return result
end
local function GetDomainOddEvenAddresses(fixtures, key, odd)
    local addresses = {}
    local order = 0
    do
        local i = 0
        while i < #fixtures do
            local leaves = GetDomainLeafAddresses(fixtures[i + 1], key)
            do
                local j = 0
                while j < #leaves do
                    if order % 2 == 0 == odd then
                        addresses[#addresses + 1] = leaves[j + 1]
                    end
                    order = order + 1
                    j = j + 1
                end
            end
            i = i + 1
        end
    end
    return addresses
end
local function GetPixelGridCommand(fixtures)
    local maxLeaves = 0
    do
        local i = 0
        while i < #fixtures do
            local leaves = GetLeafAddresses(fixtures[i + 1])
            if #leaves > maxLeaves then
                maxLeaves = #leaves
            end
            i = i + 1
        end
    end
    if #fixtures == 0 or maxLeaves == 0 then
        return ""
    end
    return (("Grid 0/0 Thru " .. tostring(#fixtures - 1)) .. "/") .. tostring(maxLeaves - 1)
end
local function CreateGroupModel(zone, number, name, fixtures, role, fixtureNumber, domain)
    return {
        number = number,
        name = name,
        zone = zone,
        fixtures = fixtures,
        role = role,
        fixtureNumber = fixtureNumber,
        domain = domain
    }
end
local function BuildMasterGroup(discoveredZone, groups)
    local zone = discoveredZone.zone
    local fixtures = discoveredZone.fixtures
    if #fixtures == 0 then
        return
    end
    local group = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_MASTER),
        zone.name .. " MASTER",
        fixtures,
        "MASTER"
    )
    groups[#groups + 1] = group
    StoreGroup(
        group,
        GetMainFixtureSelection(fixtures)
    )
end
local function BuildAllGroup(discoveredZone, groups)
    local zone = discoveredZone.zone
    local fixtures = discoveredZone.fixtures
    if #fixtures == 0 then
        return
    end
    local group = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_ALL),
        zone.name .. " ALL",
        fixtures,
        "ALL"
    )
    groups[#groups + 1] = group
    StoreGroup(
        group,
        GetMainFixtureSelection(fixtures)
    )
end
local function BuildOddEvenGroups(discoveredZone, groups)
    local zone = discoveredZone.zone
    local fixtures = discoveredZone.fixtures
    if #fixtures == 0 then
        return
    end
    local odd = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_ODD),
        zone.name .. " ODD",
        fixtures,
        "ODD"
    )
    groups[#groups + 1] = odd
    StoreGroup(
        odd,
        GetAddressSelection(GetOddEvenAddresses(fixtures, true))
    )
    local even = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_EVEN),
        zone.name .. " EVEN",
        fixtures,
        "EVEN"
    )
    groups[#groups + 1] = even
    StoreGroup(
        even,
        GetAddressSelection(GetOddEvenAddresses(fixtures, false))
    )
end
local function BuildFixOddEvenGroups(discoveredZone, groups)
    local zone = discoveredZone.zone
    local fixtures = discoveredZone.fixtures
    if #fixtures == 0 then
        return
    end
    local oddFixtures = GetFixOddEvenFixtures(fixtures, true)
    local odd = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_FIX_ODD),
        zone.name .. " FIX ODD",
        oddFixtures,
        "FIX_ODD"
    )
    groups[#groups + 1] = odd
    StoreGroup(
        odd,
        GetMainFixtureSelection(oddFixtures)
    )
    local evenFixtures = GetFixOddEvenFixtures(fixtures, false)
    local even = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_FIX_EVEN),
        zone.name .. " FIX EVEN",
        evenFixtures,
        "FIX_EVEN"
    )
    groups[#groups + 1] = even
    StoreGroup(
        even,
        GetMainFixtureSelection(evenFixtures)
    )
end
local function BuildEffectGroup(discoveredZone, groups, role, offset, suffix)
    local zone = discoveredZone.zone
    local fixtures = discoveredZone.fixtures
    if #fixtures == 0 then
        return
    end
    local hasPixelFixture = false
    local hierarchical = false
    do
        local i = 0
        while i < #fixtures do
            if IsPixelFixture(fixtures[i + 1]) then
                hasPixelFixture = true
            end
            if IsHierarchicalPixelFixture(fixtures[i + 1]) then
                hierarchical = true
            end
            i = i + 1
        end
    end
    if hierarchical then
        return
    end
    local selection = ""
    local grid
    if hasPixelFixture then
        local addresses = role == "GRID" and GetPixelGridAddresses(fixtures) or GetPixelLinearAddresses(fixtures)
        selection = GetAddressSelection(addresses)
        if role == "GRID" then
            local pixelGrid = GetPixelGridCommand(fixtures)
            if #pixelGrid > 0 then
                grid = pixelGrid
            end
        end
        do
            local i = 0
            while i < #fixtures do
                if not IsPixelFixture(fixtures[i + 1]) then
                    if #selection > 0 then
                        selection = selection .. " "
                    end
                    selection = selection .. "Fixture " .. tostring(fixtures[i + 1].number)
                end
                i = i + 1
            end
        end
    else
        selection = GetMainFixtureSelection(fixtures)
    end
    local group = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, offset),
        (zone.name .. " ") .. suffix,
        fixtures,
        role
    )
    groups[#groups + 1] = group
    StoreGroup(group, selection, grid)
end
local function BuildDomainGroups(discoveredZone, groups)
    local zone = discoveredZone.zone
    local fixtures = discoveredZone.fixtures
    local keys = GetDomainKeys(fixtures)
    do
        local d = 0
        while d < #keys do
            do
                local key = keys[d + 1]
                local domainFixtures = {}
                local masterAddresses = {}
                do
                    local i = 0
                    while i < #fixtures do
                        local fixture = fixtures[i + 1]
                        if GetDomainLeafCount(fixture, key) > 0 then
                            domainFixtures[#domainFixtures + 1] = fixture
                            local masterAddress = GetDomainMasterAddress(fixture, key)
                            if #masterAddress > 0 then
                                masterAddresses[#masterAddresses + 1] = masterAddress
                            end
                        end
                        i = i + 1
                    end
                end
                if #domainFixtures == 0 then
                    goto __continue125
                end
                local masterNumber = GetDomainGroupNumber(zone, d, GROUP_ROLE_MASTER - GROUP_ROLE_MASTER)
                local gridNumber = GetDomainGroupNumber(zone, d, GROUP_ROLE_GRID - GROUP_ROLE_ALL)
                local linearNumber = GetDomainGroupNumber(zone, d, GROUP_ROLE_LINEAR - GROUP_ROLE_ALL)
                local master = CreateGroupModel(
                    zone,
                    masterNumber,
                    ((zone.name .. " DOMAIN ") .. tostring(d + 1)) .. " MASTER",
                    domainFixtures,
                    "DOMAIN_MASTER",
                    nil,
                    d + 1
                )
                groups[#groups + 1] = master
                StoreGroup(
                    master,
                    GetAddressSelection(masterAddresses)
                )
                local gridSelection = GetDomainGridSelection(domainFixtures, key)
                local gridCommand = GetDomainGridCommand(domainFixtures, key)
                local grid = CreateGroupModel(
                    zone,
                    gridNumber,
                    ((zone.name .. " DOMAIN ") .. tostring(d + 1)) .. " GRID",
                    domainFixtures,
                    "GRID",
                    nil,
                    d + 1
                )
                groups[#groups + 1] = grid
                StoreGroup(grid, gridSelection, gridCommand)
                local linearSelection = GetDomainLinearSelection(domainFixtures, key)
                local linear = CreateGroupModel(
                    zone,
                    linearNumber,
                    ((zone.name .. " DOMAIN ") .. tostring(d + 1)) .. " LINEAR",
                    domainFixtures,
                    "LINEAR",
                    nil,
                    d + 1
                )
                groups[#groups + 1] = linear
                StoreGroup(linear, linearSelection)
                local oddNumber = GetDomainOddEvenGroupNumber(zone, d, 0)
                local odd = CreateGroupModel(
                    zone,
                    oddNumber,
                    ((zone.name .. " DOMAIN ") .. tostring(d + 1)) .. " ODD",
                    domainFixtures,
                    "ODD",
                    nil,
                    d + 1
                )
                groups[#groups + 1] = odd
                StoreGroup(
                    odd,
                    GetAddressSelection(GetDomainOddEvenAddresses(domainFixtures, key, true))
                )
                local evenNumber = GetDomainOddEvenGroupNumber(zone, d, 1)
                local even = CreateGroupModel(
                    zone,
                    evenNumber,
                    ((zone.name .. " DOMAIN ") .. tostring(d + 1)) .. " EVEN",
                    domainFixtures,
                    "EVEN",
                    nil,
                    d + 1
                )
                groups[#groups + 1] = even
                StoreGroup(
                    even,
                    GetAddressSelection(GetDomainOddEvenAddresses(domainFixtures, key, false))
                )
            end
            ::__continue125::
            d = d + 1
        end
    end
end
function ____exports.BuildGroups(discovery)
    local groups = {}
    Echo("[ABE] ================================")
    Echo("[ABE] GROUP BUILD")
    Echo("[ABE] ================================")
    do
        local i = 0
        while i < #discovery.zones do
            local discoveredZone = discovery.zones[i + 1]
            local hierarchical = false
            do
                local f = 0
                while f < #discoveredZone.fixtures do
                    if IsHierarchicalPixelFixture(discoveredZone.fixtures[f + 1]) then
                        hierarchical = true
                    end
                    f = f + 1
                end
            end
            BuildAllGroup(discoveredZone, groups)
            if hierarchical then
                BuildDomainGroups(discoveredZone, groups)
            else
                BuildEffectGroup(
                    discoveredZone,
                    groups,
                    "GRID",
                    GROUP_ROLE_GRID,
                    "GRID"
                )
                BuildEffectGroup(
                    discoveredZone,
                    groups,
                    "LINEAR",
                    GROUP_ROLE_LINEAR,
                    "LINEAR"
                )
            end
            BuildOddEvenGroups(discoveredZone, groups)
            BuildFixOddEvenGroups(discoveredZone, groups)
            BuildMasterGroup(discoveredZone, groups)
            i = i + 1
        end
    end
    Echo("[ABE] ================================")
    Echo(("[ABE] GROUP BUILD COMPLETE (" .. tostring(#groups)) .. " groups)")
    Echo("[ABE] ================================")
    return groups
end
return ____exports
 end,
["ABE_Showfile.Presets.Types"] = function(...) 
local ____exports = {}
return ____exports
 end,
["ABE_Showfile.Presets.Numbers"] = function(...) 
local ____exports = {}
____exports.PRESET_POSITION_STRAIGHT_LOW = 1
____exports.PRESET_POSITION_STRAIGHT_MID = 2
____exports.PRESET_POSITION_STRAIGHT_UP = 3
____exports.PRESET_POSITION_FAN_IN_LOW = 4
____exports.PRESET_POSITION_FAN_IN_MID = 5
____exports.PRESET_POSITION_FAN_IN_HIGH = 6
____exports.PRESET_POSITION_FAN_OUT_LOW = 7
____exports.PRESET_POSITION_FAN_OUT_MID = 8
____exports.PRESET_POSITION_FAN_OUT_HIGH = 9
____exports.PRESET_POSITION_CENTER_LOW = 10
____exports.PRESET_POSITION_CENTER_MID = 11
____exports.PRESET_POSITION_CENTER_HIGH = 12
____exports.PRESET_POSITION_X_LOW = 13
____exports.PRESET_POSITION_X_MID = 14
____exports.PRESET_POSITION_X_HIGH = 15
____exports.PRESET_POSITION_FAN_3_LOW = 16
____exports.PRESET_POSITION_FAN_3_MID = 17
____exports.PRESET_POSITION_FAN_3_HIGH = 18
____exports.PRESET_POSITION_BACKLIGHT = 19
____exports.PRESET_POSITION_BACKLIGHT_2 = 20
____exports.PRESET_POSITION_SPECIAL_1 = 21
____exports.PRESET_POSITION_SPECIAL_2 = 22
____exports.PRESET_POSITION_CALIBRATION_LOW = ____exports.PRESET_POSITION_STRAIGHT_LOW
____exports.PRESET_POSITION_CALIBRATION_MID = ____exports.PRESET_POSITION_STRAIGHT_MID
____exports.PRESET_POSITION_CALIBRATION_HIGH = ____exports.PRESET_POSITION_STRAIGHT_UP
____exports.PRESET_POSITION_CALIBRATION_CENTER = ____exports.PRESET_POSITION_CENTER_MID
____exports.PRESET_DIMMER_0 = 10
____exports.PRESET_DIMMER_10 = 11
____exports.PRESET_DIMMER_20 = 12
____exports.PRESET_DIMMER_30 = 13
____exports.PRESET_DIMMER_40 = 14
____exports.PRESET_DIMMER_50 = 15
____exports.PRESET_DIMMER_60 = 16
____exports.PRESET_DIMMER_70 = 17
____exports.PRESET_DIMMER_80 = 18
____exports.PRESET_DIMMER_90 = 19
____exports.PRESET_DIMMER_100 = 20
____exports.PRESET_GOBO_START_OFFSET = 0
____exports.PRESET_BEAM_ZOOM_NARROW = 100
____exports.PRESET_BEAM_ZOOM_MID = 101
____exports.PRESET_BEAM_ZOOM_WIDE = 102
____exports.PRESET_BEAM_FROST_OPEN = 103
____exports.PRESET_BEAM_FROST_FULL = 104
____exports.PRESET_BEAM_PRISM_OFF = 105
____exports.PRESET_BEAM_PRISM_ON = 106
____exports.PRESET_POSITION_TEMP_START = 900
____exports.PRESET_POSITION_TEMP_END = 903
function ____exports.GetZonePresetNumber(zone, offset)
    return zone.start + offset
end
function ____exports.GetGlobalPositionPresetNumber(offset)
    return offset
end
function ____exports.GetGoboPresetStart(zone)
    return ____exports.GetZonePresetNumber(zone, ____exports.PRESET_GOBO_START_OFFSET)
end
return ____exports
 end,
["ABE_Showfile.Presets.Dimmer"] = function(...) 
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Presets.Numbers")
local PRESET_DIMMER_0 = ____Numbers.PRESET_DIMMER_0
local PRESET_DIMMER_10 = ____Numbers.PRESET_DIMMER_10
local PRESET_DIMMER_20 = ____Numbers.PRESET_DIMMER_20
local PRESET_DIMMER_30 = ____Numbers.PRESET_DIMMER_30
local PRESET_DIMMER_40 = ____Numbers.PRESET_DIMMER_40
local PRESET_DIMMER_50 = ____Numbers.PRESET_DIMMER_50
local PRESET_DIMMER_60 = ____Numbers.PRESET_DIMMER_60
local PRESET_DIMMER_70 = ____Numbers.PRESET_DIMMER_70
local PRESET_DIMMER_80 = ____Numbers.PRESET_DIMMER_80
local PRESET_DIMMER_90 = ____Numbers.PRESET_DIMMER_90
local PRESET_DIMMER_100 = ____Numbers.PRESET_DIMMER_100
local GetZonePresetNumber = ____Numbers.GetZonePresetNumber
local function CreateDefinition(key, name, level, offset)
    return {
        key = key,
        name = name,
        category = "DIMMER",
        offset = offset,
        enabled = true,
        level = level
    }
end
function ____exports.GetDimmerDefinitions()
    return {
        CreateDefinition("DIM_0", "0%", 0, PRESET_DIMMER_0),
        CreateDefinition("DIM_10", "10%", 10, PRESET_DIMMER_10),
        CreateDefinition("DIM_20", "20%", 20, PRESET_DIMMER_20),
        CreateDefinition("DIM_30", "30%", 30, PRESET_DIMMER_30),
        CreateDefinition("DIM_40", "40%", 40, PRESET_DIMMER_40),
        CreateDefinition("DIM_50", "50%", 50, PRESET_DIMMER_50),
        CreateDefinition("DIM_60", "60%", 60, PRESET_DIMMER_60),
        CreateDefinition("DIM_70", "70%", 70, PRESET_DIMMER_70),
        CreateDefinition("DIM_80", "80%", 80, PRESET_DIMMER_80),
        CreateDefinition("DIM_90", "90%", 90, PRESET_DIMMER_90),
        CreateDefinition("DIM_100", "100%", 100, PRESET_DIMMER_100)
    }
end
function ____exports.BuildDimmerCapturePlan(fixture)
    local definitions = ____exports.GetDimmerDefinitions()
    local result = {}
    if not fixture.capabilities.dimmer then
        return result
    end
    do
        local i = 0
        while i < #definitions do
            local definition = definitions[i + 1]
            local presetNumber = GetZonePresetNumber(fixture.zone, definition.offset)
            result[#result + 1] = {
                key = definition.key,
                name = definition.name,
                level = definition.level,
                selectionCommand = "ClearAll; Group " .. tostring(fixture.zone.start + 3),
                valueCommand = "At " .. tostring(definition.level),
                storeCommand = ((("Store Preset 1." .. tostring(presetNumber)) .. " \"") .. definition.name) .. "\" /Overwrite /NoConfirmation",
                clearCommand = "ClearAll"
            }
            i = i + 1
        end
    end
    return result
end
function ____exports.ReportDimmerCapturePlan(fixture)
    local steps = ____exports.BuildDimmerCapturePlan(fixture)
    Echo("[ABE] DIMMER PRESET PLAN -> " .. fixture.name)
    do
        local i = 0
        while i < #steps do
            local step = steps[i + 1]
            Echo((("[ABE]   " .. step.name) .. " -> ") .. tostring(step.storeCommand))
            i = i + 1
        end
    end
end
return ____exports
 end,
["ABE_Showfile.Presets.Beam"] = function(...) 
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Presets.Numbers")
local GetZonePresetNumber = ____Numbers.GetZonePresetNumber
local PRESET_BEAM_ZOOM_NARROW = ____Numbers.PRESET_BEAM_ZOOM_NARROW
local PRESET_BEAM_ZOOM_MID = ____Numbers.PRESET_BEAM_ZOOM_MID
local PRESET_BEAM_ZOOM_WIDE = ____Numbers.PRESET_BEAM_ZOOM_WIDE
local PRESET_BEAM_FROST_OPEN = ____Numbers.PRESET_BEAM_FROST_OPEN
local PRESET_BEAM_FROST_FULL = ____Numbers.PRESET_BEAM_FROST_FULL
local PRESET_BEAM_PRISM_OFF = ____Numbers.PRESET_BEAM_PRISM_OFF
local PRESET_BEAM_PRISM_ON = ____Numbers.PRESET_BEAM_PRISM_ON
local ____Numbers = require("ABE_Showfile.Groups.Numbers")
local GetZoneGroupNumber = ____Numbers.GetZoneGroupNumber
local GROUP_ROLE_MASTER = ____Numbers.GROUP_ROLE_MASTER
local function GetDefinitions(fixture)
    return {
        {
            key = "ZOOM_NARROW",
            attribute = fixture.capabilities.zoomAttribute,
            name = "BEAM ZOOM NARROW",
            value = 0,
            offset = PRESET_BEAM_ZOOM_NARROW
        },
        {
            key = "ZOOM_MID",
            attribute = fixture.capabilities.zoomAttribute,
            name = "BEAM ZOOM MID",
            value = 50,
            offset = PRESET_BEAM_ZOOM_MID
        },
        {
            key = "ZOOM_WIDE",
            attribute = fixture.capabilities.zoomAttribute,
            name = "BEAM ZOOM WIDE",
            value = 100,
            offset = PRESET_BEAM_ZOOM_WIDE
        },
        {
            key = "FROST_OPEN",
            attribute = fixture.capabilities.frostAttribute,
            name = "BEAM FROST OPEN",
            value = 0,
            offset = PRESET_BEAM_FROST_OPEN
        },
        {
            key = "FROST_FULL",
            attribute = fixture.capabilities.frostAttribute,
            name = "BEAM FROST FULL",
            value = 100,
            offset = PRESET_BEAM_FROST_FULL
        },
        {
            key = "PRISM_OFF",
            attribute = fixture.capabilities.prismAttribute,
            name = "BEAM PRISM OFF",
            value = 0,
            offset = PRESET_BEAM_PRISM_OFF
        },
        {
            key = "PRISM_ON",
            attribute = fixture.capabilities.prismAttribute,
            name = "BEAM PRISM ON",
            value = 100,
            offset = PRESET_BEAM_PRISM_ON
        }
    }
end
function ____exports.BuildBeamCapturePlan(fixture)
    local result = {}
    local masterGroup = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER)
    local definitions = GetDefinitions(fixture)
    do
        local i = 0
        while i < #definitions do
            do
                local definition = definitions[i + 1]
                if definition.attribute == nil or #definition.attribute == 0 then
                    goto __continue5
                end
                local presetNumber = GetZonePresetNumber(fixture.zone, definition.offset)
                result[#result + 1] = {
                    key = definition.key,
                    name = definition.name,
                    selectionCommand = "ClearAll; Group " .. tostring(masterGroup),
                    valueCommand = (("Attribute \"" .. definition.attribute) .. "\" At ") .. tostring(definition.value),
                    storeCommand = ((("Store Preset 3." .. tostring(presetNumber)) .. " \"") .. definition.name) .. "\" /Overwrite /NoConfirmation",
                    clearCommand = "ClearAll"
                }
            end
            ::__continue5::
            i = i + 1
        end
    end
    return result
end
function ____exports.ReportBeamCapturePlan(fixture)
    local steps = ____exports.BuildBeamCapturePlan(fixture)
    Echo("[ABE] BEAM PRESET PLAN -> " .. fixture.name)
    Echo("[ABE]   ZOOM ATTRIBUTE=" .. tostring(fixture.capabilities.zoomAttribute))
    Echo("[ABE]   FROST ATTRIBUTE=" .. tostring(fixture.capabilities.frostAttribute))
    Echo("[ABE]   PRISM ATTRIBUTE=" .. tostring(fixture.capabilities.prismAttribute))
    Echo("[ABE]   STEPS=" .. tostring(#steps))
    do
        local i = 0
        while i < #steps do
            local step = steps[i + 1]
            Echo("[ABE]   " .. step.name)
            Echo("[ABE]     VALUE: " .. tostring(step.valueCommand))
            Echo("[ABE]     STORE: " .. tostring(step.storeCommand))
            i = i + 1
        end
    end
end
return ____exports
 end,
["ABE_Showfile.Presets.Gobo"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringSubstring = ____lualib.__TS__StringSubstring
local __TS__Number = ____lualib.__TS__Number
local __TS__NumberIsFinite = ____lualib.__TS__NumberIsFinite
local ____exports = {}
local ____Patch = require("ABE_Showfile.Fixtures.Patch")
local GetPatchContext = ____Patch.GetPatchContext
local GetPatchFixtures = ____Patch.GetPatchFixtures
local FindGroupingFixture = ____Patch.FindGroupingFixture
local GetObjectChildren = ____Patch.GetObjectChildren
local GetPatchedFixtureNumber = ____Patch.GetPatchedFixtureNumber
local GetPatchedFixtureName = ____Patch.GetPatchedFixtureName
local ____Numbers = require("ABE_Showfile.Groups.Numbers")
local GetZoneGroupNumber = ____Numbers.GetZoneGroupNumber
local GROUP_ROLE_MASTER = ____Numbers.GROUP_ROLE_MASTER
local ____Numbers = require("ABE_Showfile.Presets.Numbers")
local GetGoboPresetStart = ____Numbers.GetGoboPresetStart
____exports.ABE_GOBO_ROTATION_SLOTS = {
    "STOP",
    "SLOW",
    "MID",
    "FAST",
    "SYMMETRICAL"
}
local function GetStringProperty(handle, property)
    do
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local value = handle.Get(handle, property)
            if value ~= nil and value ~= nil then
                return true, tostring(value)
            end
        end)
        if ____try and ____hasReturned then
            return ____returnValue
        end
    end
    return ""
end
local function GetNamedAddress(handle)
    do
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local address = handle.ToAddr(handle, true)
            if address ~= nil and address ~= nil then
                return true, tostring(address)
            end
        end)
        if ____try and ____hasReturned then
            return ____returnValue
        end
    end
    return ""
end
local function GetChannelSetName(handle, fallbackIndex)
    local name = GetStringProperty(handle, "NAME")
    if #name > 0 then
        return name
    end
    local address = GetNamedAddress(handle)
    if #address > 0 then
        local slash = -1
        do
            local i = 0
            while i < #address do
                if __TS__StringSubstring(address, i, i + 1) == "/" then
                    slash = i
                end
                i = i + 1
            end
        end
        if slash >= 0 and slash + 1 < #address then
            return __TS__StringSubstring(address, slash + 1)
        end
    end
    return "#" .. tostring(fallbackIndex)
end
local function IsGoboAttribute(attribute)
    return (string.find(attribute, "Gobo", nil, true) or 0) - 1 == 0 and (string.find(attribute, "Pos", nil, true) or 0) - 1 < 0
end
local function IsGoboRotationAttribute(attribute)
    return (string.find(attribute, "Gobo", nil, true) or 0) - 1 == 0 and (string.find(attribute, "Pos", nil, true) or 0) - 1 >= 0
end
local function GetWheelSlotIndex(channelSet, fallbackIndex)
    local raw = GetStringProperty(channelSet, "WHEELSLOTINDEX")
    if #raw > 0 then
        local value = __TS__Number(raw)
        if __TS__NumberIsFinite(value) and value >= 0 then
            return value
        end
    end
    return fallbackIndex
end
local function GetDMXPercent(value)
    if #value == 0 then
        return 0
    end
    local number = __TS__Number(value)
    if not __TS__NumberIsFinite(number) then
        return 0
    end
    local percent = number / 16777215 * 100
    if percent < 0 then
        return 0
    end
    if percent > 100 then
        return 100
    end
    return math.floor(percent * 10000 + 0.5) / 10000
end
local function GetChannelSetValuePercent(dmxFrom, dmxTo, isFirstChannelSet)
    local from = __TS__Number(dmxFrom)
    local to = __TS__Number(dmxTo)
    if not __TS__NumberIsFinite(from) or not __TS__NumberIsFinite(to) then
        return 0
    end
    if isFirstChannelSet and from == 0 then
        return 0
    end
    local midpoint = (from + to) / 2
    return math.floor(GetDMXPercent(tostring(midpoint)) * 100 + 0.5) / 100
end
local function BuildChannelSetPlanForFixture(fixtureHandle, fixtureNumber, fixtureName, presetStart)
    local logicalGobos = {}
    local rotations = {}
    local channels = GetUIChannels(fixtureHandle, true)
    if channels == nil or channels == nil then
        return {
            fixtureNumber = fixtureNumber,
            fixtureName = fixtureName,
            presetStart = presetStart,
            logicalGobos = logicalGobos,
            rotations = rotations
        }
    end
    for key in pairs(channels) do
        do
            local channel = channels[key]
            if channel == nil or channel == nil then
                goto __continue30
            end
            local attribute = tostring(channel.SUBATTRIBUTE)
            if not IsGoboAttribute(attribute) and not IsGoboRotationAttribute(attribute) then
                goto __continue30
            end
            local rawIndex = channel.INDEX
            if type(rawIndex) ~= "number" then
                goto __continue30
            end
            local uiIndex = rawIndex - 1
            local attributeIndex = nil
            do
                local function ____catch(err)
                    attributeIndex = nil
                end
                local ____try, ____hasReturned = pcall(function()
                    attributeIndex = GetAttributeIndex(attribute)
                end)
                if not ____try then
                    ____catch(____hasReturned)
                end
            end
            if attributeIndex == nil or attributeIndex == nil then
                goto __continue30
            end
            local channelFunction = nil
            do
                local function ____catch(err)
                    channelFunction = nil
                end
                local ____try, ____hasReturned = pcall(function()
                    channelFunction = GetChannelFunction(uiIndex, attributeIndex)
                end)
                if not ____try then
                    ____catch(____hasReturned)
                end
            end
            if channelFunction == nil or channelFunction == nil then
                goto __continue30
            end
            local channelSets = {}
            do
                local function ____catch(err)
                    channelSets = {}
                end
                local ____try, ____hasReturned = pcall(function()
                    channelSets = GetObjectChildren(channelFunction)
                end)
                if not ____try then
                    ____catch(____hasReturned)
                end
            end
            if IsGoboRotationAttribute(attribute) then
                do
                    local s = 0
                    while s < #channelSets do
                        do
                            local channelSet = channelSets[s + 1]
                            if channelSet == nil or channelSet == nil then
                                goto __continue44
                            end
                            local dmxFrom = GetStringProperty(channelSet, "DMXFROM")
                            local dmxTo = GetStringProperty(channelSet, "DMXTO")
                            rotations[#rotations + 1] = {
                                attribute = attribute,
                                channelSetIndex = s + 1,
                                name = GetChannelSetName(channelSet, s + 1),
                                dmxFrom = dmxFrom,
                                dmxTo = dmxTo,
                                physicalFrom = GetStringProperty(channelSet, "PHYSICALFROM"),
                                physicalTo = GetStringProperty(channelSet, "PHYSICALTO"),
                                address = GetNamedAddress(channelSet),
                                valuePercent = GetChannelSetValuePercent(dmxFrom, dmxTo, false)
                            }
                        end
                        ::__continue44::
                        s = s + 1
                    end
                end
                goto __continue30
            end
            do
                local s = 0
                while s < #channelSets do
                    do
                        local channelSet = channelSets[s + 1]
                        if channelSet == nil or channelSet == nil then
                            goto __continue47
                        end
                        local wheelSlotIndex = GetWheelSlotIndex(channelSet, s)
                        local dmxFrom = GetStringProperty(channelSet, "DMXFROM")
                        local dmxTo = GetStringProperty(channelSet, "DMXTO")
                        local entry = {
                            attribute = attribute,
                            channelSetIndex = s + 1,
                            wheelSlotIndex = wheelSlotIndex,
                            dmxFrom = dmxFrom,
                            dmxTo = dmxTo,
                            physicalFrom = GetStringProperty(channelSet, "PHYSICALFROM"),
                            physicalTo = GetStringProperty(channelSet, "PHYSICALTO"),
                            name = GetChannelSetName(channelSet, s + 1),
                            address = GetNamedAddress(channelSet)
                        }
                        local logical = nil
                        do
                            local i = 0
                            while i < #logicalGobos do
                                if logicalGobos[i + 1].attribute == attribute and logicalGobos[i + 1].wheelSlotIndex == wheelSlotIndex then
                                    logical = logicalGobos[i + 1]
                                    break
                                end
                                i = i + 1
                            end
                        end
                        if logical == nil then
                            logical = {
                                attribute = attribute,
                                wheelSlotIndex = wheelSlotIndex,
                                name = entry.name,
                                channelSets = {},
                                valuePercent = GetChannelSetValuePercent(dmxFrom, dmxTo, s == 0),
                                channelSetIndex = entry.channelSetIndex
                            }
                            logicalGobos[#logicalGobos + 1] = logical
                        end
                        local ____logical_channelSets_0 = logical.channelSets
                        ____logical_channelSets_0[#____logical_channelSets_0 + 1] = entry
                    end
                    ::__continue47::
                    s = s + 1
                end
            end
        end
        ::__continue30::
    end
    return {
        fixtureNumber = fixtureNumber,
        fixtureName = fixtureName,
        presetStart = presetStart,
        logicalGobos = logicalGobos,
        rotations = rotations
    }
end
local function FindFixtureHandle(fixture)
    local context = GetPatchContext()
    if context == nil then
        return nil
    end
    local grouping = FindGroupingFixture(context.fixtures, fixture.zone.start)
    if grouping == nil then
        return nil
    end
    local children = GetObjectChildren(grouping)
    do
        local i = 0
        while i < #children do
            local child = children[i + 1]
            if child ~= nil and child ~= nil and GetPatchedFixtureNumber(child) == fixture.number then
                return child
            end
            i = i + 1
        end
    end
    return nil
end
function ____exports.BuildGoboChannelSetPlan(fixtureHandle, fixtureNumber, fixtureName)
    local zoneStart = math.floor(fixtureNumber / 1000) * 1000
    return BuildChannelSetPlanForFixture(fixtureHandle, fixtureNumber, fixtureName, zoneStart)
end
function ____exports.BuildGoboPresetPlan(fixture)
    local handle = FindFixtureHandle(fixture)
    if handle == nil then
        return {}
    end
    local presetStart = GetGoboPresetStart(fixture.zone)
    local plan = BuildChannelSetPlanForFixture(handle, fixture.number, fixture.name, presetStart)
    local steps = {}
    local masterGroup = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER)
    do
        local i = 0
        while i < #plan.logicalGobos do
            local logical = plan.logicalGobos[i + 1]
            local presetNumber = presetStart + i
            steps[#steps + 1] = {
                presetNumber = presetNumber,
                category = "GOBO",
                attribute = logical.attribute,
                index = logical.wheelSlotIndex,
                name = logical.name,
                valuePercent = logical.valuePercent,
                selectionCommand = "ClearAll; Group " .. tostring(masterGroup),
                valueCommand = (("Attribute \"" .. logical.attribute) .. "\" At ChannelSet ") .. tostring(logical.channelSetIndex),
                storeCommand = ((((((("Store Preset 3." .. tostring(presetNumber)) .. " \"") .. logical.attribute) .. " ") .. tostring(logical.wheelSlotIndex)) .. " - ") .. logical.name) .. "\" /Overwrite /NoConfirmation",
                clearCommand = "ClearAll"
            }
            i = i + 1
        end
    end
    return steps
end
--- Rotation placeholders are deliberately per wheel / per GoboXPos attribute.
-- No ChannelSet is selected here: STOP/SLOW/MID/FAST/SYMMETRICAL are manual
-- fixture-type configuration slots and must not guess how a fixture implements
-- its rotation channel.
-- 
-- Numbering starts immediately after the discovered logical gobo presets in the
-- same zone block. Five placeholders are created for every discovered GoboXPos.
function ____exports.BuildGoboRotationPresetPlan(fixture)
    local handle = FindFixtureHandle(fixture)
    if handle == nil then
        return {}
    end
    local presetStart = GetGoboPresetStart(fixture.zone)
    local plan = BuildChannelSetPlanForFixture(handle, fixture.number, fixture.name, presetStart)
    local masterGroup = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER)
    local steps = {}
    local presetNumber = presetStart + #plan.logicalGobos
    local attributes = {}
    do
        local i = 0
        while i < #plan.rotations do
            local attribute = plan.rotations[i + 1].attribute
            local exists = false
            do
                local a = 0
                while a < #attributes do
                    if attributes[a + 1] == attribute then
                        exists = true
                        break
                    end
                    a = a + 1
                end
            end
            if not exists then
                attributes[#attributes + 1] = attribute
            end
            i = i + 1
        end
    end
    do
        local a = 0
        while a < #attributes do
            local attribute = attributes[a + 1]
            do
                local s = 0
                while s < #____exports.ABE_GOBO_ROTATION_SLOTS do
                    local slot = ____exports.ABE_GOBO_ROTATION_SLOTS[s + 1]
                    steps[#steps + 1] = {
                        presetNumber = presetNumber,
                        category = "GOBO_ROTATION",
                        attribute = attribute,
                        index = s,
                        name = (attribute .. " ROT ") .. slot,
                        valuePercent = 0,
                        selectionCommand = "ClearAll; Group " .. tostring(masterGroup),
                        valueCommand = "",
                        storeCommand = ((((("Store Preset 3." .. tostring(presetNumber)) .. " \"") .. attribute) .. " ROT ") .. slot) .. "\" /Overwrite /NoConfirmation",
                        clearCommand = "ClearAll"
                    }
                    presetNumber = presetNumber + 1
                    s = s + 1
                end
            end
            a = a + 1
        end
    end
    return steps
end
local function GetFixturePlanForReport(fixture)
    local handle = FindFixtureHandle(fixture)
    if handle == nil then
        return {
            fixtureNumber = fixture.number,
            fixtureName = fixture.name,
            presetStart = GetGoboPresetStart(fixture.zone),
            logicalGobos = {},
            rotations = {}
        }
    end
    return BuildChannelSetPlanForFixture(
        handle,
        fixture.number,
        fixture.name,
        GetGoboPresetStart(fixture.zone)
    )
end
function ____exports.ReportGoboPresetPlan(fixture)
    local goboSteps = ____exports.BuildGoboPresetPlan(fixture)
    local rotationSteps = ____exports.BuildGoboRotationPresetPlan(fixture)
    local plan = GetFixturePlanForReport(fixture)
    Echo(((("[ABE] GOBO PRESET PLAN -> " .. fixture.name) .. " (") .. tostring(fixture.number)) .. ")")
    Echo("[ABE]   GOBO START: 3." .. tostring(GetGoboPresetStart(fixture.zone)))
    Echo("[ABE]   LOGICAL GOBO PRESETS=" .. tostring(#goboSteps))
    do
        local i = 0
        while i < #goboSteps do
            local step = goboSteps[i + 1]
            Echo(((((((((("[ABE]   3." .. tostring(step.presetNumber)) .. " GOBO ") .. step.attribute) .. " SLOT ") .. tostring(step.index)) .. " -> ") .. step.name) .. " | ChannelSet ") .. tostring(plan.logicalGobos[i + 1].channelSetIndex)) .. " | At ChannelSet")
            i = i + 1
        end
    end
    Echo("[ABE]   ROTATION: MANUAL FIXTURE-TYPE CONFIG")
    Echo("[ABE]   ROTATION SLOTS: STOP / SLOW / MID / FAST / SYMMETRICAL")
    Echo("[ABE]   ROTATION PLACEHOLDERS=" .. tostring(#rotationSteps))
    do
        local i = 0
        while i < #rotationSteps do
            Echo(((("[ABE]   3." .. tostring(rotationSteps[i + 1].presetNumber)) .. " ") .. rotationSteps[i + 1].name) .. " | EMPTY PLACEHOLDER")
            i = i + 1
        end
    end
    Echo("[ABE]   DISCOVERED ROTATION CHANNELSETS=" .. tostring(#plan.rotations))
end
local function IsGoboRelatedAttribute(attribute)
    return IsGoboAttribute(attribute) or IsGoboRotationAttribute(attribute)
end
local function DebugGoboUIChannelsForFixture(fixtureHandle, fixtureNumber, fixtureName)
    local plan = ____exports.BuildGoboChannelSetPlan(fixtureHandle, fixtureNumber, fixtureName)
    local channels = GetUIChannels(fixtureHandle, true)
    if channels == nil or channels == nil then
        return 0
    end
    local relatedCount = 0
    Echo("[ABE] ========================================")
    Echo((("[ABE] FIXTURE " .. tostring(fixtureNumber)) .. " ") .. fixtureName)
    Echo("[ABE] GOBO / ROTATION CHANNELS")
    Echo("[ABE] ========================================")
    for key in pairs(channels) do
        do
            local channel = channels[key]
            if channel == nil or channel == nil then
                goto __continue87
            end
            local attribute = tostring(channel.SUBATTRIBUTE)
            if not IsGoboRelatedAttribute(attribute) then
                goto __continue87
            end
            relatedCount = relatedCount + 1
            Echo("[ABE] UI CHANNEL #" .. tostring(relatedCount))
            Echo("[ABE]   KEY=" .. tostring(key))
            Echo("[ABE]   INDEX(raw)=" .. tostring(channel.INDEX))
            Echo("[ABE]   SUBATTRIBUTE=" .. attribute)
            Echo("[ABE]   NAME=" .. tostring(channel.NAME))
        end
        ::__continue87::
    end
    Echo("[ABE] ========================================")
    Echo("[ABE] LOGICAL GOBO CALIBRATION DETAILS")
    Echo("[ABE] Each logical slot below lists ALL ChannelSets that were collapsed into it.")
    Echo("[ABE] This is read-only diagnostic output; no values are written.")
    do
        local i = 0
        while i < #plan.logicalGobos do
            local logical = plan.logicalGobos[i + 1]
            Echo((((((("[ABE] SLOT " .. tostring(logical.wheelSlotIndex)) .. " -> ") .. logical.name) .. " | LOGICAL VALUE=") .. tostring(logical.valuePercent)) .. "% | CHANNELSET=") .. tostring(logical.channelSetIndex))
            Echo((("[ABE]   ATTRIBUTE=" .. logical.attribute) .. " | CHANNELSETS=") .. tostring(#logical.channelSets))
            do
                local s = 0
                while s < #logical.channelSets do
                    local entry = logical.channelSets[s + 1]
                    local fromNumber = __TS__Number(entry.dmxFrom)
                    local toNumber = __TS__Number(entry.dmxTo)
                    local midpointText = "n/a"
                    local midpointPercentText = "n/a"
                    if __TS__NumberIsFinite(fromNumber) and __TS__NumberIsFinite(toNumber) then
                        local midpoint = (fromNumber + toNumber) / 2
                        midpointText = tostring(midpoint)
                        midpointPercentText = tostring(GetDMXPercent(tostring(midpoint))) .. "%"
                    end
                    Echo((((("[ABE]   SET #" .. tostring(entry.channelSetIndex)) .. " NAME=") .. entry.name) .. " WHEELSLOTINDEX=") .. tostring(entry.wheelSlotIndex))
                    Echo((((((("[ABE]     DMX=" .. entry.dmxFrom) .. " - ") .. entry.dmxTo) .. " | MIDPOINT=") .. midpointText) .. " | MIDPOINT%=") .. midpointPercentText)
                    Echo((((("[ABE]     PHYSICAL=" .. entry.physicalFrom) .. " - ") .. entry.physicalTo) .. " | ADDR=") .. entry.address)
                    s = s + 1
                end
            end
            i = i + 1
        end
    end
    Echo("[ABE] GOBO ROTATION CHANNEL SETS (DISCOVERY ONLY)")
    do
        local i = 0
        while i < #plan.rotations do
            local rotation = plan.rotations[i + 1]
            Echo(((((((((((("[ABE]   " .. rotation.attribute) .. " SET ") .. tostring(rotation.channelSetIndex)) .. " -> ") .. rotation.name) .. " DMX=") .. rotation.dmxFrom) .. "-") .. rotation.dmxTo) .. " VALUE=") .. tostring(rotation.valuePercent)) .. "%")
            i = i + 1
        end
    end
    local goboSteps = ____exports.BuildGoboPresetPlan({
        number = fixtureNumber,
        name = fixtureName,
        zone = {
            id = math.floor(fixtureNumber / 1000),
            key = "Z" .. tostring(math.floor(fixtureNumber / 1000)),
            name = "",
            start = math.floor(fixtureNumber / 1000) * 1000,
            ["end"] = math.floor(fixtureNumber / 1000) * 1000 + 999
        },
        capabilities = {gobo1 = true, gobo2 = true}
    })
    Echo("[ABE] GOBO PRESET COMMANDS")
    do
        local i = 0
        while i < #goboSteps do
            Echo((((("[ABE]   " .. goboSteps[i + 1].storeCommand) .. " | Attribute \"") .. goboSteps[i + 1].attribute) .. "\" At ChannelSet ") .. tostring(goboSteps[i + 1].index))
            i = i + 1
        end
    end
    Echo("[ABE] ROTATION PLACEHOLDER COMMANDS")
    local rotationSteps = ____exports.BuildGoboRotationPresetPlan({
        number = fixtureNumber,
        name = fixtureName,
        zone = {
            id = math.floor(fixtureNumber / 1000),
            key = "Z" .. tostring(math.floor(fixtureNumber / 1000)),
            name = "",
            start = math.floor(fixtureNumber / 1000) * 1000,
            ["end"] = math.floor(fixtureNumber / 1000) * 1000 + 999
        },
        capabilities = {gobo1 = true, gobo2 = true}
    })
    do
        local i = 0
        while i < #rotationSteps do
            Echo(("[ABE]   " .. rotationSteps[i + 1].storeCommand) .. " | EMPTY")
            i = i + 1
        end
    end
    Echo("[ABE] GOBO UI CHANNELS FOUND=" .. tostring(relatedCount))
    return relatedCount
end
function ____exports.DebugGoboChannelSetPlan()
    local context = GetPatchContext()
    if context == nil then
        Echo("[ABE] GOBO UI CHANNEL DEBUG: patch unavailable")
        return
    end
    local patchFixtures = GetPatchFixtures(context.fixtures)
    Echo("[ABE] ========================================")
    Echo("[ABE] GOBO LOGICAL SLOT / ROTATION PLAN")
    Echo("[ABE] NUMBERING: GOBO START = 3.<ZONE START>")
    Echo("[ABE] ROTATION: MANUAL FIXTURE-TYPE CONFIG")
    Echo("[ABE] ROTATION SLOTS: STOP / SLOW / MID / FAST / SYMMETRICAL")
    Echo("[ABE] IMPORTANT: READ ONLY - NOTHING IS WRITTEN")
    Echo("[ABE] ========================================")
    local fixtureCount = 0
    local uiChannelCount = 0
    do
        local g = 0
        while g < #patchFixtures do
            do
                local grouping = patchFixtures[g + 1]
                if grouping == nil or grouping == nil then
                    goto __continue105
                end
                local zoneStart = GetPatchedFixtureNumber(grouping)
                if zoneStart == nil or zoneStart < 1000 or zoneStart % 1000 ~= 0 then
                    goto __continue105
                end
                local children = GetObjectChildren(grouping)
                do
                    local i = 0
                    while i < #children do
                        do
                            local fixtureHandle = children[i + 1]
                            if fixtureHandle == nil or fixtureHandle == nil then
                                goto __continue109
                            end
                            local fixtureNumber = GetPatchedFixtureNumber(fixtureHandle)
                            if fixtureNumber == nil or fixtureNumber < zoneStart + 1 then
                                goto __continue109
                            end
                            local fixtureNameValue = GetPatchedFixtureName(fixtureHandle)
                            local fixtureName = fixtureNameValue == nil and "Fixture " .. tostring(fixtureNumber) or fixtureNameValue
                            local count = DebugGoboUIChannelsForFixture(fixtureHandle, fixtureNumber, fixtureName)
                            if count > 0 then
                                fixtureCount = fixtureCount + 1
                                uiChannelCount = uiChannelCount + count
                            end
                        end
                        ::__continue109::
                        i = i + 1
                    end
                end
            end
            ::__continue105::
            g = g + 1
        end
    end
    Echo("[ABE] ========================================")
    Echo("[ABE] GOBO LOGICAL PLAN COMPLETE")
    Echo("[ABE] FIXTURES WITH GOBO CHANNELS=" .. tostring(fixtureCount))
    Echo("[ABE] GOBO / ROTATION UI CHANNELS=" .. tostring(uiChannelCount))
    Echo("[ABE] ROTATION PRESETS ARE PLACEHOLDERS ONLY")
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE")
    Echo("[ABE] ========================================")
end
function ____exports.ExecuteGoboPresetBuild(fixture)
    local steps = ____exports.BuildGoboPresetPlan(fixture)
    if #steps == 0 then
        return 0
    end
    local created = 0
    do
        local i = 0
        while i < #steps do
            local step = steps[i + 1]
            Echo((((((((((("[ABE] GOBO BUILD -> 3." .. tostring(step.presetNumber)) .. " ") .. step.category) .. " ") .. step.attribute) .. " #") .. tostring(step.index)) .. " -> ") .. step.name) .. " | ChannelSet ") .. tostring(step.index))
            do
                local function ____catch(err)
                    Echo("[ABE]   FAILED 3." .. tostring(step.presetNumber))
                end
                local ____try, ____hasReturned = pcall(function()
                    Cmd(step.selectionCommand)
                    Cmd(step.valueCommand)
                    Cmd(step.storeCommand)
                    created = created + 1
                    Echo("[ABE]   STORED 3." .. tostring(step.presetNumber))
                end)
                if not ____try then
                    ____catch(____hasReturned)
                end
            end
            Cmd(step.clearCommand)
            i = i + 1
        end
    end
    return created
end
function ____exports.ExecuteGoboRotationPresetBuild(fixture)
    local steps = ____exports.BuildGoboRotationPresetPlan(fixture)
    if #steps == 0 then
        return 0
    end
    local created = 0
    do
        local i = 0
        while i < #steps do
            local step = steps[i + 1]
            Echo((("[ABE] GOBO ROTATION PLACEHOLDER -> 3." .. tostring(step.presetNumber)) .. " ") .. step.name)
            do
                local function ____catch(err)
                    Echo("[ABE]   FAILED 3." .. tostring(step.presetNumber))
                end
                local ____try, ____hasReturned = pcall(function()
                    Cmd(step.selectionCommand)
                    Cmd(step.storeCommand)
                    created = created + 1
                    Echo("[ABE]   STORED EMPTY PLACEHOLDER 3." .. tostring(step.presetNumber))
                end)
                if not ____try then
                    ____catch(____hasReturned)
                end
            end
            Cmd(step.clearCommand)
            i = i + 1
        end
    end
    return created
end
return ____exports
 end,
["ABE_Showfile.Presets.Definitions"] = function(...) 
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Presets.Numbers")
local PRESET_POSITION_STRAIGHT_LOW = ____Numbers.PRESET_POSITION_STRAIGHT_LOW
local PRESET_POSITION_STRAIGHT_MID = ____Numbers.PRESET_POSITION_STRAIGHT_MID
local PRESET_POSITION_STRAIGHT_UP = ____Numbers.PRESET_POSITION_STRAIGHT_UP
local PRESET_POSITION_FAN_IN_LOW = ____Numbers.PRESET_POSITION_FAN_IN_LOW
local PRESET_POSITION_FAN_IN_MID = ____Numbers.PRESET_POSITION_FAN_IN_MID
local PRESET_POSITION_FAN_IN_HIGH = ____Numbers.PRESET_POSITION_FAN_IN_HIGH
local PRESET_POSITION_FAN_OUT_LOW = ____Numbers.PRESET_POSITION_FAN_OUT_LOW
local PRESET_POSITION_FAN_OUT_MID = ____Numbers.PRESET_POSITION_FAN_OUT_MID
local PRESET_POSITION_FAN_OUT_HIGH = ____Numbers.PRESET_POSITION_FAN_OUT_HIGH
local PRESET_POSITION_CENTER_LOW = ____Numbers.PRESET_POSITION_CENTER_LOW
local PRESET_POSITION_CENTER_MID = ____Numbers.PRESET_POSITION_CENTER_MID
local PRESET_POSITION_CENTER_HIGH = ____Numbers.PRESET_POSITION_CENTER_HIGH
local PRESET_POSITION_X_LOW = ____Numbers.PRESET_POSITION_X_LOW
local PRESET_POSITION_X_MID = ____Numbers.PRESET_POSITION_X_MID
local PRESET_POSITION_X_HIGH = ____Numbers.PRESET_POSITION_X_HIGH
local PRESET_POSITION_FAN_3_LOW = ____Numbers.PRESET_POSITION_FAN_3_LOW
local PRESET_POSITION_FAN_3_MID = ____Numbers.PRESET_POSITION_FAN_3_MID
local PRESET_POSITION_FAN_3_HIGH = ____Numbers.PRESET_POSITION_FAN_3_HIGH
local PRESET_POSITION_BACKLIGHT = ____Numbers.PRESET_POSITION_BACKLIGHT
local PRESET_POSITION_BACKLIGHT_2 = ____Numbers.PRESET_POSITION_BACKLIGHT_2
local PRESET_POSITION_SPECIAL_1 = ____Numbers.PRESET_POSITION_SPECIAL_1
local PRESET_POSITION_SPECIAL_2 = ____Numbers.PRESET_POSITION_SPECIAL_2
local function CreatePositionDefinition(key, name, offset)
    return {
        key = key,
        name = name,
        category = "POSITION",
        offset = offset,
        enabled = true
    }
end
function ____exports.GetPositionDefinitions(fixture)
    local ____ = fixture
    return {
        CreatePositionDefinition("STRAIGHT_LOW", "STRAIGHT LOW", PRESET_POSITION_STRAIGHT_LOW),
        CreatePositionDefinition("STRAIGHT_MID", "STRAIGHT MID", PRESET_POSITION_STRAIGHT_MID),
        CreatePositionDefinition("STRAIGHT_HIGH", "STRAIGHT HIGH", PRESET_POSITION_STRAIGHT_UP),
        CreatePositionDefinition("FAN_IN_LOW", "FAN IN LOW", PRESET_POSITION_FAN_IN_LOW),
        CreatePositionDefinition("FAN_IN_MID", "FAN IN MID", PRESET_POSITION_FAN_IN_MID),
        CreatePositionDefinition("FAN_IN_HIGH", "FAN IN HIGH", PRESET_POSITION_FAN_IN_HIGH),
        CreatePositionDefinition("FAN_OUT_LOW", "FAN OUT LOW", PRESET_POSITION_FAN_OUT_LOW),
        CreatePositionDefinition("FAN_OUT_MID", "FAN OUT MID", PRESET_POSITION_FAN_OUT_MID),
        CreatePositionDefinition("FAN_OUT_HIGH", "FAN OUT HIGH", PRESET_POSITION_FAN_OUT_HIGH),
        CreatePositionDefinition("CENTER_LOW", "CENTER LOW", PRESET_POSITION_CENTER_LOW),
        CreatePositionDefinition("CENTER_MID", "CENTER MID", PRESET_POSITION_CENTER_MID),
        CreatePositionDefinition("CENTER_HIGH", "CENTER HIGH", PRESET_POSITION_CENTER_HIGH),
        CreatePositionDefinition("X_LOW", "X LOW", PRESET_POSITION_X_LOW),
        CreatePositionDefinition("X_MID", "X MID", PRESET_POSITION_X_MID),
        CreatePositionDefinition("X_HIGH", "X HIGH", PRESET_POSITION_X_HIGH),
        CreatePositionDefinition("FAN_3_LOW", "3 FAN LOW", PRESET_POSITION_FAN_3_LOW),
        CreatePositionDefinition("FAN_3_MID", "3 FAN MID", PRESET_POSITION_FAN_3_MID),
        CreatePositionDefinition("FAN_3_HIGH", "3 FAN HIGH", PRESET_POSITION_FAN_3_HIGH),
        CreatePositionDefinition("BACKLIGHT", "BACKLIGHT", PRESET_POSITION_BACKLIGHT),
        CreatePositionDefinition("BACKLIGHT_2", "BACKLIGHT 2", PRESET_POSITION_BACKLIGHT_2),
        CreatePositionDefinition("SPECIAL_1", "SPECIAL 1", PRESET_POSITION_SPECIAL_1),
        CreatePositionDefinition("SPECIAL_2", "SPECIAL 2", PRESET_POSITION_SPECIAL_2)
    }
end
return ____exports
 end,
["ABE_Showfile.Presets.PositionGeometry"] = function(...) 
local ____exports = {}
local function EmptyPoint()
    return {x = 0, y = 0, z = 0}
end
function ____exports.AnalyzePositionGeometry(fixtures)
    local availableCount = 0
    local minX = 0
    local minY = 0
    local minZ = 0
    local maxX = 0
    local maxY = 0
    local maxZ = 0
    do
        local i = 0
        while i < #fixtures do
            do
                local position = fixtures[i + 1].position
                if not position.available or position.x == nil or position.y == nil or position.z == nil then
                    goto __continue5
                end
                if availableCount == 0 then
                    minX = position.x
                    minY = position.y
                    minZ = position.z
                    maxX = position.x
                    maxY = position.y
                    maxZ = position.z
                else
                    if position.x < minX then
                        minX = position.x
                    end
                    if position.y < minY then
                        minY = position.y
                    end
                    if position.z < minZ then
                        minZ = position.z
                    end
                    if position.x > maxX then
                        maxX = position.x
                    end
                    if position.y > maxY then
                        maxY = position.y
                    end
                    if position.z > maxZ then
                        maxZ = position.z
                    end
                end
                availableCount = availableCount + 1
            end
            ::__continue5::
            i = i + 1
        end
    end
    if availableCount == 0 then
        return nil
    end
    local center = {x = (minX + maxX) / 2, y = (minY + maxY) / 2, z = (minZ + maxZ) / 2}
    return {
        fixtureCount = #fixtures,
        availableCount = availableCount,
        min = {x = minX, y = minY, z = minZ},
        max = {x = maxX, y = maxY, z = maxZ},
        center = center,
        down = {x = center.x, y = center.y, z = minZ},
        mid = {x = center.x, y = center.y, z = center.z},
        up = {x = center.x, y = center.y, z = maxZ}
    }
end
function ____exports.ReportPositionGeometry(geometry)
    Echo((("[ABE] POSITION 3D -> fixtures=" .. tostring(geometry.fixtureCount)) .. " available=") .. tostring(geometry.availableCount))
    Echo((((((((((("[ABE]   BOUNDS X=" .. tostring(geometry.min.x)) .. "..") .. tostring(geometry.max.x)) .. " Y=") .. tostring(geometry.min.y)) .. "..") .. tostring(geometry.max.y)) .. " Z=") .. tostring(geometry.min.z)) .. "..") .. tostring(geometry.max.z))
    Echo((((("[ABE]   CENTER=" .. tostring(geometry.center.x)) .. ",") .. tostring(geometry.center.y)) .. ",") .. tostring(geometry.center.z))
    Echo((((("[ABE]   DOWN=" .. tostring(geometry.down.x)) .. ",") .. tostring(geometry.down.y)) .. ",") .. tostring(geometry.down.z))
    Echo((((("[ABE]   MID=" .. tostring(geometry.mid.x)) .. ",") .. tostring(geometry.mid.y)) .. ",") .. tostring(geometry.mid.z))
    Echo((((("[ABE]   UP=" .. tostring(geometry.up.x)) .. ",") .. tostring(geometry.up.y)) .. ",") .. tostring(geometry.up.z))
end
return ____exports
 end,
["ABE_Showfile.Presets.PositionCalibration"] = function(...) 
local ____exports = {}
local function Clamp(value, min, max)
    if value < min then
        return min
    end
    if value > max then
        return max
    end
    return value
end
local function Interpolate(a, b, t)
    return a + (b - a) * t
end
local function ResolveReferenceValue(targetZ, minZ, midZ, maxZ, down, mid, up)
    if maxZ <= minZ then
        return mid
    end
    if targetZ <= midZ then
        local span = midZ - minZ
        local t = span <= 0 and 0 or Clamp((targetZ - minZ) / span, 0, 1)
        return Interpolate(down, mid, t)
    end
    local span = maxZ - midZ
    local t = span <= 0 and 1 or Clamp((targetZ - midZ) / span, 0, 1)
    return Interpolate(mid, up, t)
end
--- Resolve TILT from the real DOWN/MID/UP programmer references.
function ____exports.ResolveReferenceTilt(targetZ, minZ, midZ, maxZ, references)
    return ResolveReferenceValue(
        targetZ,
        minZ,
        midZ,
        maxZ,
        references.down.tilt,
        references.mid.tilt,
        references.up.tilt
    )
end
--- Resolve both PAN and TILT from the three straight reference positions.
-- 
-- This is intentionally a vertical calibration model. Three straight points
-- provide a reliable Z->PAN/TILT relationship, but they do not contain enough
-- information to derive a horizontal fan/PAN displacement.
function ____exports.ResolveReferencePosition(targetZ, minZ, midZ, maxZ, references)
    return {
        pan = ResolveReferenceValue(
            targetZ,
            minZ,
            midZ,
            maxZ,
            references.down.pan,
            references.mid.pan,
            references.up.pan
        ),
        tilt = ResolveReferenceValue(
            targetZ,
            minZ,
            midZ,
            maxZ,
            references.down.tilt,
            references.mid.tilt,
            references.up.tilt
        )
    }
end
local function ResolveAxis(target, reference, calibration)
    local dx = target.x - reference.x
    local dy = target.y - reference.y
    local dz = target.z - reference.z
    return Clamp(calibration.center + dx * calibration.perX + dy * calibration.perY + dz * calibration.perZ, calibration.min, calibration.max)
end
function ____exports.ResolveCalibratedPosition(target, calibration, geometryMinZ, geometryMidZ, geometryMaxZ)
    local pan = ResolveAxis(target, calibration.reference, calibration.pan)
    local tilt = ResolveAxis(target, calibration.reference, calibration.tilt)
    if calibration.references ~= nil and geometryMinZ ~= nil and geometryMidZ ~= nil and geometryMaxZ ~= nil then
        local referencePosition = ____exports.ResolveReferencePosition(
            target.z,
            geometryMinZ,
            geometryMidZ,
            geometryMaxZ,
            calibration.references
        )
        pan = referencePosition.pan
        tilt = referencePosition.tilt
    end
    return {pan = pan, tilt = tilt}
end
function ____exports.CreateReferenceCalibration(downPan, downTilt, midPan, midTilt, upPan, upTilt)
    return {down = {pan = downPan, tilt = downTilt}, mid = {pan = midPan, tilt = midTilt}, up = {pan = upPan, tilt = upTilt}}
end
function ____exports.ReportPositionCalibration(calibration)
    Echo("[ABE] POSITION CALIBRATION -> " .. calibration.key)
    Echo((((("[ABE]   REF=" .. tostring(calibration.reference.x)) .. ",") .. tostring(calibration.reference.y)) .. ",") .. tostring(calibration.reference.z))
    if calibration.references ~= nil then
        Echo((("[ABE]   DOWN PAN/TILT=" .. tostring(calibration.references.down.pan)) .. "/") .. tostring(calibration.references.down.tilt))
        Echo((("[ABE]   MID  PAN/TILT=" .. tostring(calibration.references.mid.pan)) .. "/") .. tostring(calibration.references.mid.tilt))
        Echo((("[ABE]   UP   PAN/TILT=" .. tostring(calibration.references.up.pan)) .. "/") .. tostring(calibration.references.up.tilt))
        return
    end
    Echo((((("[ABE]   PAN center=" .. tostring(calibration.pan.center)) .. " range=") .. tostring(calibration.pan.min)) .. "..") .. tostring(calibration.pan.max))
    Echo((((("[ABE]   TILT center=" .. tostring(calibration.tilt.center)) .. " range=") .. tostring(calibration.tilt.min)) .. "..") .. tostring(calibration.tilt.max))
end
return ____exports
 end,
["ABE_Showfile.Presets.PositionResolver"] = function(...) 
local ____exports = {}
local ____PositionGeometry = require("ABE_Showfile.Presets.PositionGeometry")
local AnalyzePositionGeometry = ____PositionGeometry.AnalyzePositionGeometry
local function CreateResult(fixtureNumber, key, point)
    return {fixtureNumber = fixtureNumber, key = key, point = point}
end
local function AddForAll(fixtures, key, point)
    local result = {}
    do
        local i = 0
        while i < #fixtures do
            result[#result + 1] = CreateResult(fixtures[i + 1].number, key, point)
            i = i + 1
        end
    end
    return result
end
local function BuildFan(fixtures, key, outer)
    local geometry = AnalyzePositionGeometry(fixtures)
    local result = {}
    if geometry == nil then
        return result
    end
    local dx = geometry.max.x - geometry.min.x
    local dy = geometry.max.y - geometry.min.y
    local span = math.sqrt(dx * dx + dy * dy)
    local safeSpan = span > 0 and span or 1
    do
        local i = 0
        while i < #fixtures do
            do
                local fixture = fixtures[i + 1]
                local position = fixture.position
                if not position.available or position.x == nil or position.y == nil or position.z == nil then
                    goto __continue9
                end
                local offsetX = position.x - geometry.center.x
                local offsetY = position.y - geometry.center.y
                local distance = math.sqrt(offsetX * offsetX + offsetY * offsetY)
                local normalized = math.min(distance / safeSpan, 1)
                local factor = outer and normalized or 1 - normalized
                result[#result + 1] = CreateResult(fixture.number, key, {x = geometry.center.x + offsetX * factor, y = geometry.center.y + offsetY * factor, z = geometry.center.z})
            end
            ::__continue9::
            i = i + 1
        end
    end
    return result
end
local function BuildX(fixtures)
    local geometry = AnalyzePositionGeometry(fixtures)
    local result = {}
    if geometry == nil then
        return result
    end
    local spanX = geometry.max.x - geometry.min.x
    local spanY = geometry.max.y - geometry.min.y
    do
        local i = 0
        while i < #fixtures do
            do
                local fixture = fixtures[i + 1]
                local position = fixture.position
                if not position.available or position.x == nil or position.y == nil then
                    goto __continue14
                end
                local normalizedX = spanX > 0 and (position.x - geometry.min.x) / spanX or 0.5
                local normalizedY = spanY > 0 and (position.y - geometry.min.y) / spanY or 0.5
                local diagonal = normalizedX > 0.5 == (normalizedY > 0.5)
                local targetX = diagonal and geometry.min.x or geometry.max.x
                local targetY = diagonal and geometry.min.y or geometry.max.y
                result[#result + 1] = CreateResult(fixture.number, "X", {x = targetX, y = targetY, z = geometry.center.z})
            end
            ::__continue14::
            i = i + 1
        end
    end
    return result
end
function ____exports.ResolvePositionPreset(fixtures, key)
    if key == "DOWN" or key == "MID" or key == "UP" then
        return AddForAll(fixtures, key, {x = 0, y = 0, z = 0})
    end
    local geometry = AnalyzePositionGeometry(fixtures)
    if geometry == nil then
        return {}
    end
    if key == "CENTER" then
        return AddForAll(fixtures, key, geometry.center)
    end
    if key == "FAN_IN" then
        return BuildFan(fixtures, key, false)
    end
    if key == "FAN_OUT" then
        return BuildFan(fixtures, key, true)
    end
    if key == "X" then
        return BuildX(fixtures)
    end
    Echo("[ABE] Unknown position resolver key: " .. key)
    return {}
end
function ____exports.ReportResolvedPosition(results)
    do
        local i = 0
        while i < #results do
            local result = results[i + 1]
            Echo((((((((("[ABE] " .. result.key) .. " Fixture ") .. tostring(result.fixtureNumber)) .. " -> ") .. tostring(result.point.x)) .. ",") .. tostring(result.point.y)) .. ",") .. tostring(result.point.z))
            i = i + 1
        end
    end
end
return ____exports
 end,
["ABE_Showfile.Presets.Position"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringCharAt = ____lualib.__TS__StringCharAt
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Groups.Numbers")
local GROUP_ROLE_MASTER = ____Numbers.GROUP_ROLE_MASTER
local GetZoneGroupNumber = ____Numbers.GetZoneGroupNumber
local ____PositionCalibration = require("ABE_Showfile.Presets.PositionCalibration")
local ResolveCalibratedPosition = ____PositionCalibration.ResolveCalibratedPosition
local ____Numbers = require("ABE_Showfile.Presets.Numbers")
local PRESET_POSITION_STRAIGHT_LOW = ____Numbers.PRESET_POSITION_STRAIGHT_LOW
local PRESET_POSITION_STRAIGHT_MID = ____Numbers.PRESET_POSITION_STRAIGHT_MID
local PRESET_POSITION_STRAIGHT_UP = ____Numbers.PRESET_POSITION_STRAIGHT_UP
local PRESET_POSITION_CENTER_MID = ____Numbers.PRESET_POSITION_CENTER_MID
local function EscapeCommandString(value)
    local result = ""
    do
        local i = 0
        while i < #value do
            local character = __TS__StringCharAt(value, i)
            if character == "\\" then
                result = result .. "\\\\"
            elseif character == "\"" then
                result = result .. "\\\""
            else
                result = result .. character
            end
            i = i + 1
        end
    end
    return result
end
local function FormatNumber(value)
    return tostring(math.floor(value * 1000 + 0.5) / 1000)
end
local function BuildFixtureSelection(fixtures)
    if #fixtures == 0 then
        return "Fixture"
    end
    local contiguous = true
    do
        local i = 1
        while i < #fixtures do
            if fixtures[i + 1].number ~= fixtures[i].number + 1 then
                contiguous = false
                break
            end
            i = i + 1
        end
    end
    if contiguous and #fixtures > 1 then
        return (("Fixture " .. tostring(fixtures[1].number)) .. " Thru ") .. tostring(fixtures[#fixtures].number)
    end
    local result = "Fixture "
    do
        local i = 0
        while i < #fixtures do
            if i > 0 then
                result = result .. " + "
            end
            result = result .. tostring(fixtures[i + 1].number)
            i = i + 1
        end
    end
    return result
end
local function GetPositionSelection(fixtures)
    if #fixtures == 0 then
        return ""
    end
    return "Group " .. tostring(GetZoneGroupNumber(fixtures[1].zone, GROUP_ROLE_MASTER))
end
function ____exports.GetPositionTargets()
    return {
        {
            key = "STRAIGHT_LOW",
            name = "STRAIGHT LOW",
            mode = "ABSOLUTE",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "STRAIGHT_MID",
            name = "STRAIGHT MID",
            mode = "ABSOLUTE",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "STRAIGHT_HIGH",
            name = "STRAIGHT HIGH",
            mode = "ABSOLUTE",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "FAN_IN_LOW",
            name = "FAN IN LOW",
            mode = "ALIGN",
            align = "INNER",
            requiresUserRange = true
        },
        {
            key = "FAN_IN_MID",
            name = "FAN IN MID",
            mode = "ALIGN",
            align = "INNER",
            requiresUserRange = true
        },
        {
            key = "FAN_IN_HIGH",
            name = "FAN IN HIGH",
            mode = "ALIGN",
            align = "INNER",
            requiresUserRange = true
        },
        {
            key = "FAN_OUT_LOW",
            name = "FAN OUT LOW",
            mode = "ALIGN",
            align = "OUTER",
            requiresUserRange = true
        },
        {
            key = "FAN_OUT_MID",
            name = "FAN OUT MID",
            mode = "ALIGN",
            align = "OUTER",
            requiresUserRange = true
        },
        {
            key = "FAN_OUT_HIGH",
            name = "FAN OUT HIGH",
            mode = "ALIGN",
            align = "OUTER",
            requiresUserRange = true
        },
        {
            key = "CENTER_LOW",
            name = "CENTER LOW",
            mode = "ABSOLUTE",
            align = "CENTER",
            requiresUserRange = true
        },
        {
            key = "CENTER_MID",
            name = "CENTER MID",
            mode = "ABSOLUTE",
            align = "CENTER",
            requiresUserRange = true
        },
        {
            key = "CENTER_HIGH",
            name = "CENTER HIGH",
            mode = "ABSOLUTE",
            align = "CENTER",
            requiresUserRange = true
        },
        {
            key = "X_LOW",
            name = "X LOW",
            mode = "ALIGN",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "X_MID",
            name = "X MID",
            mode = "ALIGN",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "X_HIGH",
            name = "X HIGH",
            mode = "ALIGN",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "FAN_3_LOW",
            name = "3 FAN LOW",
            mode = "MAGIC",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "FAN_3_MID",
            name = "3 FAN MID",
            mode = "MAGIC",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "FAN_3_HIGH",
            name = "3 FAN HIGH",
            mode = "MAGIC",
            align = "OFF",
            requiresUserRange = true
        },
        {
            key = "BACKLIGHT",
            name = "BACKLIGHT",
            mode = "MANUAL",
            align = "OFF",
            requiresUserRange = false
        },
        {
            key = "BACKLIGHT_2",
            name = "BACKLIGHT 2",
            mode = "MANUAL",
            align = "OFF",
            requiresUserRange = false
        },
        {
            key = "SPECIAL_1",
            name = "SPECIAL 1",
            mode = "MANUAL",
            align = "OFF",
            requiresUserRange = false
        },
        {
            key = "SPECIAL_2",
            name = "SPECIAL 2",
            mode = "MANUAL",
            align = "OFF",
            requiresUserRange = false
        }
    }
end
function ____exports.BuildPositionPlan(fixture, definitions)
    return {
        fixture = fixture,
        targets = ____exports.GetPositionTargets(),
        definitions = definitions
    }
end
function ____exports.BuildCalibratedPositionCommand(fixture, position)
    return {
        fixtureSelection = GetPositionSelection({fixture}),
        valueCommand = (("Attribute \"Pan\" At " .. FormatNumber(position.pan)) .. "; Attribute \"Tilt\" At ") .. FormatNumber(position.tilt),
        storeCommand = ""
    }
end
function ____exports.BuildPositionPresetCommand(fixture, definition, presetNumber)
    return {
        fixtureSelection = GetPositionSelection({fixture}),
        valueCommand = "",
        storeCommand = ((("Store Preset 2." .. tostring(presetNumber)) .. " \"") .. EscapeCommandString(definition.name)) .. "\" /Overwrite /NoConfirmation"
    }
end
function ____exports.BuildPositionCaptureStep(fixture, definition, presetNumber)
    local command = ____exports.BuildPositionPresetCommand(fixture, definition, presetNumber)
    return {
        key = definition.key,
        name = definition.name,
        selectionCommand = "ClearAll; " .. command.fixtureSelection,
        storeCommand = command.storeCommand,
        clearCommand = "ClearAll"
    }
end
local function GetStraightPresetNumber(key)
    if (string.find(key, "_LOW", nil, true) or 0) - 1 >= 0 then
        return PRESET_POSITION_STRAIGHT_LOW
    end
    if (string.find(key, "_HIGH", nil, true) or 0) - 1 >= 0 then
        return PRESET_POSITION_STRAIGHT_UP
    end
    return PRESET_POSITION_STRAIGHT_MID
end
function ____exports.BuildReferencePositionCaptureStep(fixtures, definition, presetNumber, targets)
    local ____ = targets
    if #fixtures == 0 then
        return {
            key = definition.key,
            name = definition.name,
            selectionCommand = "ClearAll",
            valueCommand = "",
            storeCommand = "",
            clearCommand = "ClearAll"
        }
    end
    local selection = GetPositionSelection(fixtures)
    local straightPreset = GetStraightPresetNumber(definition.key)
    local valueCommand = ""
    if definition.key == "STRAIGHT_LOW" or definition.key == "STRAIGHT_MID" or definition.key == "STRAIGHT_HIGH" then
        valueCommand = "At Preset 2." .. tostring(straightPreset)
    elseif definition.key == "CENTER_MID" then
        valueCommand = "At Preset 2." .. tostring(PRESET_POSITION_CENTER_MID)
    elseif (string.find(definition.key, "CENTER_", nil, true) or 0) - 1 == 0 then
        valueCommand = (((("At Preset 2." .. tostring(straightPreset)) .. "; Attribute \"Pan\" At Preset 2.") .. tostring(PRESET_POSITION_CENTER_MID)) .. "; Attribute \"Tilt\" At Preset 2.") .. tostring(straightPreset)
    elseif (string.find(definition.key, "X_", nil, true) or 0) - 1 == 0 then
        valueCommand = ("At Preset 2." .. tostring(straightPreset)) .. "; Attribute \"Pan\" At Absolute Physical (Max Pan) Thru (Min Pan)"
    elseif (string.find(definition.key, "FAN_OUT_", nil, true) or 0) - 1 == 0 then
        valueCommand = ("At Preset 2." .. tostring(straightPreset)) .. "; Attribute \"Pan\" At Absolute Physical (Min Pan) Thru (Max Pan)"
    elseif (string.find(definition.key, "FAN_IN_", nil, true) or 0) - 1 == 0 then
        valueCommand = ("At Preset 2." .. tostring(straightPreset)) .. "; Attribute \"Pan\" At Absolute Physical (Max Pan) Thru (Min Pan)"
    elseif (string.find(definition.key, "FAN_3_", nil, true) or 0) - 1 == 0 then
        valueCommand = (("At Preset 2." .. tostring(straightPreset)) .. "; Set Selection MAtricks \"XWings\" 3; Attribute \"Pan\" At Absolute Physical (Max Pan) Thru (Min Pan); Reset Selection MAtricks; Attribute \"Tilt\" At Preset 2.") .. tostring(straightPreset)
    end
    return {
        key = definition.key,
        name = definition.name,
        selectionCommand = "ClearAll; " .. selection,
        valueCommand = valueCommand,
        storeCommand = ((("Store Preset 2." .. tostring(presetNumber)) .. " \"") .. EscapeCommandString(definition.name)) .. "\" /Merge /NoConfirmation",
        clearCommand = "ClearAll"
    }
end
function ____exports.BuildNativePositionCaptureStep(fixtures, definition, presetNumber)
    return ____exports.BuildReferencePositionCaptureStep(fixtures, definition, presetNumber)
end
function ____exports.BuildAutomaticPositionCaptureStep(fixtures, definition, presetNumber, targets, calibrations)
    local valueCommand = ""
    local fixtureValues = {}
    local minZ = 0
    local maxZ = 0
    local count = 0
    do
        local i = 0
        while i < #fixtures do
            do
                local position = fixtures[i + 1].position
                if not position.available or position.z == nil then
                    goto __continue40
                end
                if count == 0 then
                    minZ = position.z
                    maxZ = position.z
                else
                    if position.z < minZ then
                        minZ = position.z
                    end
                    if position.z > maxZ then
                        maxZ = position.z
                    end
                end
                count = count + 1
            end
            ::__continue40::
            i = i + 1
        end
    end
    local midZ = (minZ + maxZ) / 2
    do
        local i = 0
        while i < #targets do
            do
                local target = targets[i + 1]
                local calibration
                do
                    local c = 0
                    while c < #calibrations do
                        if calibrations[c + 1].fixtureNumber == target.fixtureNumber then
                            calibration = calibrations[c + 1].calibration
                            break
                        end
                        c = c + 1
                    end
                end
                if calibration == nil then
                    goto __continue47
                end
                local ____ResolveCalibratedPosition_4 = ResolveCalibratedPosition
                local ____calibration_3 = calibration
                local ____temp_0
                if count == 0 then
                    ____temp_0 = nil
                else
                    ____temp_0 = minZ
                end
                local ____temp_1
                if count == 0 then
                    ____temp_1 = nil
                else
                    ____temp_1 = midZ
                end
                local ____temp_2
                if count == 0 then
                    ____temp_2 = nil
                else
                    ____temp_2 = maxZ
                end
                local position = ____ResolveCalibratedPosition_4(
                    target,
                    ____calibration_3,
                    ____temp_0,
                    ____temp_1,
                    ____temp_2
                )
                fixtureValues[#fixtureValues + 1] = {fixtureNumber = target.fixtureNumber, pan = position.pan, tilt = position.tilt}
                if valueCommand ~= "" then
                    valueCommand = valueCommand .. "; "
                end
                valueCommand = valueCommand .. (((("Fixture " .. tostring(target.fixtureNumber)) .. "; Attribute \"Pan\" At ") .. FormatNumber(position.pan)) .. "; Attribute \"Tilt\" At ") .. FormatNumber(position.tilt)
            end
            ::__continue47::
            i = i + 1
        end
    end
    local finalSelection = BuildFixtureSelection(fixtures)
    return {
        key = definition.key,
        name = definition.name,
        selectionCommand = "ClearAll",
        fixtureValues = fixtureValues,
        finalSelectionCommand = finalSelection,
        valueCommand = valueCommand == "" and finalSelection or (valueCommand .. "; ") .. finalSelection,
        storeCommand = ((("Store Preset 2." .. tostring(presetNumber)) .. " \"") .. EscapeCommandString(definition.name)) .. "\" /Merge /NoConfirmation",
        clearCommand = "ClearAll"
    }
end
return ____exports
 end,
["ABE_Showfile.Presets.Builder"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringTrim = ____lualib.__TS__StringTrim
local __TS__StringSplit = ____lualib.__TS__StringSplit
local ____exports = {}
local function ExecuteCommand(command)
    local trimmed = __TS__StringTrim(command)
    if trimmed == "" then
        return true
    end
    do
        local function ____catch(err)
            Echo("[ABE] PRESET CMD ERROR -> " .. trimmed)
            return true, false
        end
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            Cmd(trimmed)
            Echo("OK:" .. trimmed)
            return true, true
        end)
        if not ____try then
            ____hasReturned, ____returnValue = ____catch(____hasReturned)
        end
        if ____hasReturned then
            return ____returnValue
        end
    end
end
local function ExecuteCommandString(commandSequence)
    local commands = __TS__StringSplit(commandSequence, ";")
    do
        local i = 0
        while i < #commands do
            if not ExecuteCommand(commands[i + 1]) then
                return false
            end
            i = i + 1
        end
    end
    return true
end
local function ExecuteCommandList(commands)
    do
        local i = 0
        while i < #commands do
            if not ExecuteCommand(commands[i + 1]) then
                return false
            end
            i = i + 1
        end
    end
    return true
end
local function ExecuteFixtureValues(values)
    do
        local i = 0
        while i < #values do
            local value = values[i + 1]
            do
                local function ____catch(err)
                    Echo("[ABE] PRESET FIXTURE VALUE ERROR -> " .. tostring(value.fixtureNumber))
                    return true, false
                end
                local ____try, ____hasReturned, ____returnValue = pcall(function()
                    Cmd("Fixture " .. tostring(value.fixtureNumber))
                    Echo("OK:Fixture " .. tostring(value.fixtureNumber))
                    Cmd("Attribute \"Pan\" At " .. tostring(value.pan))
                    Echo("OK:Attribute \"Pan\" At " .. tostring(value.pan))
                    Cmd("Attribute \"Tilt\" At " .. tostring(value.tilt))
                    Echo("OK:Attribute \"Tilt\" At " .. tostring(value.tilt))
                end)
                if not ____try then
                    ____hasReturned, ____returnValue = ____catch(____hasReturned)
                end
                if ____hasReturned then
                    return ____returnValue
                end
            end
            i = i + 1
        end
    end
    return true
end
local function ExecuteCommandSequence(commandSequence)
    if type(commandSequence) == "string" then
        return ExecuteCommandString(commandSequence)
    end
    return ExecuteCommandList(commandSequence)
end
function ____exports.ExecutePresetCapturePlan(steps)
    local executed = 0
    local failed = 0
    do
        local i = 0
        while i < #steps do
            do
                local step = steps[i + 1]
                Echo("[ABE] PRESET BUILD -> " .. step.name)
                if not ExecuteCommandSequence(step.clearCommand) then
                    failed = failed + 1
                    goto __continue23
                end
                if not ExecuteCommandSequence(step.selectionCommand) then
                    failed = failed + 1
                    ExecuteCommandSequence(step.clearCommand)
                    goto __continue23
                end
                if step.fixtureValues ~= nil then
                    if not ExecuteFixtureValues(step.fixtureValues) then
                        failed = failed + 1
                        ExecuteCommandSequence(step.clearCommand)
                        goto __continue23
                    end
                elseif step.valueCommand ~= nil then
                    if not ExecuteCommandSequence(step.valueCommand) then
                        failed = failed + 1
                        ExecuteCommandSequence(step.clearCommand)
                        goto __continue23
                    end
                end
                if step.finalSelectionCommand ~= nil then
                    if not ExecuteCommandSequence(step.finalSelectionCommand) then
                        failed = failed + 1
                        ExecuteCommandSequence(step.clearCommand)
                        goto __continue23
                    end
                end
                if not ExecuteCommandSequence(step.storeCommand) then
                    failed = failed + 1
                    ExecuteCommandSequence(step.clearCommand)
                    goto __continue23
                end
                ExecuteCommandSequence(step.clearCommand)
                executed = executed + 1
            end
            ::__continue23::
            i = i + 1
        end
    end
    return {executed = executed, failed = failed}
end
return ____exports
 end,
["ABE_Showfile.Presets.PositionMacro"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringCharAt = ____lualib.__TS__StringCharAt
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Groups.Numbers")
local GROUP_ROLE_MASTER = ____Numbers.GROUP_ROLE_MASTER
local GROUP_ROLE_FIX_ODD = ____Numbers.GROUP_ROLE_FIX_ODD
local GROUP_ROLE_FIX_EVEN = ____Numbers.GROUP_ROLE_FIX_EVEN
local GROUP_ROLE_ODD = ____Numbers.GROUP_ROLE_ODD
local GROUP_ROLE_EVEN = ____Numbers.GROUP_ROLE_EVEN
local GetZoneGroupNumber = ____Numbers.GetZoneGroupNumber
local ____Numbers = require("ABE_Showfile.Presets.Numbers")
local PRESET_POSITION_STRAIGHT_LOW = ____Numbers.PRESET_POSITION_STRAIGHT_LOW
local PRESET_POSITION_STRAIGHT_MID = ____Numbers.PRESET_POSITION_STRAIGHT_MID
local PRESET_POSITION_STRAIGHT_UP = ____Numbers.PRESET_POSITION_STRAIGHT_UP
local PRESET_POSITION_FAN_IN_LOW = ____Numbers.PRESET_POSITION_FAN_IN_LOW
local PRESET_POSITION_FAN_IN_MID = ____Numbers.PRESET_POSITION_FAN_IN_MID
local PRESET_POSITION_FAN_IN_HIGH = ____Numbers.PRESET_POSITION_FAN_IN_HIGH
local PRESET_POSITION_FAN_OUT_LOW = ____Numbers.PRESET_POSITION_FAN_OUT_LOW
local PRESET_POSITION_FAN_OUT_MID = ____Numbers.PRESET_POSITION_FAN_OUT_MID
local PRESET_POSITION_FAN_OUT_HIGH = ____Numbers.PRESET_POSITION_FAN_OUT_HIGH
local PRESET_POSITION_CENTER_LOW = ____Numbers.PRESET_POSITION_CENTER_LOW
local PRESET_POSITION_CENTER_MID = ____Numbers.PRESET_POSITION_CENTER_MID
local PRESET_POSITION_CENTER_HIGH = ____Numbers.PRESET_POSITION_CENTER_HIGH
local PRESET_POSITION_X_LOW = ____Numbers.PRESET_POSITION_X_LOW
local PRESET_POSITION_X_MID = ____Numbers.PRESET_POSITION_X_MID
local PRESET_POSITION_X_HIGH = ____Numbers.PRESET_POSITION_X_HIGH
local PRESET_POSITION_FAN_3_LOW = ____Numbers.PRESET_POSITION_FAN_3_LOW
local PRESET_POSITION_FAN_3_MID = ____Numbers.PRESET_POSITION_FAN_3_MID
local PRESET_POSITION_FAN_3_HIGH = ____Numbers.PRESET_POSITION_FAN_3_HIGH
local PRESET_POSITION_BACKLIGHT = ____Numbers.PRESET_POSITION_BACKLIGHT
local PRESET_POSITION_BACKLIGHT_2 = ____Numbers.PRESET_POSITION_BACKLIGHT_2
local PRESET_POSITION_SPECIAL_1 = ____Numbers.PRESET_POSITION_SPECIAL_1
local PRESET_POSITION_SPECIAL_2 = ____Numbers.PRESET_POSITION_SPECIAL_2
local PRESET_POSITION_TEMP_START = ____Numbers.PRESET_POSITION_TEMP_START
local PRESET_POSITION_TEMP_END = ____Numbers.PRESET_POSITION_TEMP_END
local MACRO_WAIT = 0.05
____exports.POSITION_MACRO_NUMBER = 1000
local function EscapeCommandString(value)
    local result = ""
    do
        local i = 0
        while i < #value do
            local c = __TS__StringCharAt(value, i)
            if c == "\\" then
                result = result .. "\\\\"
            elseif c == "\"" then
                result = result .. "\\\""
            else
                result = result .. c
            end
            i = i + 1
        end
    end
    return result
end
local function AddLine(lines, command)
    lines[#lines + 1] = {command = command, wait = MACRO_WAIT}
end
local function StorePreset(lines, number, name, overwrite)
    if overwrite == nil then
        overwrite = false
    end
    AddLine(
        lines,
        ((((("Store Preset 2." .. tostring(number)) .. " \"") .. EscapeCommandString(name)) .. "\" ") .. (overwrite and "/Overwrite" or "/Merge")) .. " /NoConfirmation"
    )
end
local function StoreTemporaryPreset(lines, number)
    AddLine(
        lines,
        ("Store Preset 2." .. tostring(number)) .. " /Merge /NoConfirmation"
    )
end
local function StoreEmptyPreset(lines, number, name)
    AddLine(lines, "ClearAll")
    StorePreset(lines, number, name, true)
end
local function SelectPositionMaster(lines, zone)
    AddLine(
        lines,
        "Group " .. tostring(GetZoneGroupNumber(zone, GROUP_ROLE_MASTER))
    )
end
local function IsMultiInstanceZone(discoveredZone)
    do
        local i = 0
        while i < #discoveredZone.fixtures do
            if discoveredZone.fixtures[i + 1].profile.multiInstance then
                return true
            end
            i = i + 1
        end
    end
    return false
end
local function BuildFan(lines, zone, straightPreset, panPreset, globalPreset, name)
    SelectPositionMaster(lines, zone)
    AddLine(
        lines,
        "At Preset 2." .. tostring(straightPreset)
    )
    AddLine(
        lines,
        "Attribute \"Pan\" At Preset 2." .. tostring(panPreset)
    )
    StorePreset(lines, globalPreset, name)
end
local function BuildCenter(lines, zone, straightPreset, globalPreset, name)
    SelectPositionMaster(lines, zone)
    AddLine(
        lines,
        "At Preset 2." .. tostring(straightPreset)
    )
    AddLine(
        lines,
        "Attribute \"Pan\" At Preset 2." .. tostring(PRESET_POSITION_CENTER_MID)
    )
    AddLine(
        lines,
        "Attribute \"Tilt\" At Preset 2." .. tostring(straightPreset)
    )
    StorePreset(lines, globalPreset, name)
end
local function BuildX(lines, zone, multiInstance, straightPreset, panPreset, globalPreset, name)
    SelectPositionMaster(lines, zone)
    AddLine(
        lines,
        "At Preset 2." .. tostring(straightPreset)
    )
    AddLine(
        lines,
        "Attribute \"Pan\" At Preset 2." .. tostring(panPreset)
    )
    StorePreset(lines, globalPreset, name)
end
local function BuildThreeFan(lines, zone, straightPreset, panPreset, globalPreset, name)
    SelectPositionMaster(lines, zone)
    AddLine(
        lines,
        "At Preset 2." .. tostring(straightPreset)
    )
    AddLine(
        lines,
        "Attribute \"Pan\" At Preset 2." .. tostring(panPreset)
    )
    StorePreset(lines, globalPreset, name)
end
local function BuildZoneContribution(lines, discoveredZone)
    local zone = discoveredZone.zone
    if #discoveredZone.fixtures == 0 then
        return
    end
    local multiInstance = IsMultiInstanceZone(discoveredZone)
    local tempLowPan = zone.start + PRESET_POSITION_TEMP_START
    local tempFanInPan = tempLowPan + 1
    local tempFanOutPan = tempLowPan + 2
    local tempXPan = zone.start + PRESET_POSITION_TEMP_END
    local fixEven = GetZoneGroupNumber(zone, GROUP_ROLE_FIX_EVEN)
    local fixOdd = GetZoneGroupNumber(zone, GROUP_ROLE_FIX_ODD)
    AddLine(lines, "ClearAll")
    SelectPositionMaster(lines, zone)
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPanBase")
    StoreTemporaryPreset(lines, tempLowPan)
    SelectPositionMaster(lines, zone)
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan Thru $ABE_Pos_MinPan")
    StoreTemporaryPreset(lines, tempFanInPan)
    SelectPositionMaster(lines, zone)
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan Thru $ABE_Pos_MaxPan")
    StoreTemporaryPreset(lines, tempFanOutPan)
    if multiInstance then
        AddLine(
            lines,
            "Group " .. tostring(fixEven)
        )
        AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan")
        AddLine(
            lines,
            "Group " .. tostring(fixOdd)
        )
        AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan")
    else
        AddLine(
            lines,
            "Group " .. tostring(GetZoneGroupNumber(zone, GROUP_ROLE_EVEN))
        )
        AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan")
        AddLine(
            lines,
            "Group " .. tostring(GetZoneGroupNumber(zone, GROUP_ROLE_ODD))
        )
        AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan")
    end
    StoreTemporaryPreset(lines, tempXPan)
    BuildFan(
        lines,
        zone,
        PRESET_POSITION_STRAIGHT_LOW,
        tempFanInPan,
        PRESET_POSITION_FAN_IN_LOW,
        "FAN IN LOW"
    )
    BuildFan(
        lines,
        zone,
        PRESET_POSITION_STRAIGHT_MID,
        tempFanInPan,
        PRESET_POSITION_FAN_IN_MID,
        "FAN IN MID"
    )
    BuildFan(
        lines,
        zone,
        PRESET_POSITION_STRAIGHT_UP,
        tempFanInPan,
        PRESET_POSITION_FAN_IN_HIGH,
        "FAN IN HIGH"
    )
    BuildFan(
        lines,
        zone,
        PRESET_POSITION_STRAIGHT_LOW,
        tempFanOutPan,
        PRESET_POSITION_FAN_OUT_LOW,
        "FAN OUT LOW"
    )
    BuildFan(
        lines,
        zone,
        PRESET_POSITION_STRAIGHT_MID,
        tempFanOutPan,
        PRESET_POSITION_FAN_OUT_MID,
        "FAN OUT MID"
    )
    BuildFan(
        lines,
        zone,
        PRESET_POSITION_STRAIGHT_UP,
        tempFanOutPan,
        PRESET_POSITION_FAN_OUT_HIGH,
        "FAN OUT HIGH"
    )
    BuildCenter(
        lines,
        zone,
        PRESET_POSITION_STRAIGHT_LOW,
        PRESET_POSITION_CENTER_LOW,
        "CENTER LOW"
    )
    BuildCenter(
        lines,
        zone,
        PRESET_POSITION_STRAIGHT_UP,
        PRESET_POSITION_CENTER_HIGH,
        "CENTER HIGH"
    )
    BuildX(
        lines,
        zone,
        multiInstance,
        PRESET_POSITION_STRAIGHT_LOW,
        tempXPan,
        PRESET_POSITION_X_LOW,
        "X LOW"
    )
    BuildX(
        lines,
        zone,
        multiInstance,
        PRESET_POSITION_STRAIGHT_MID,
        tempXPan,
        PRESET_POSITION_X_MID,
        "X MID"
    )
    BuildX(
        lines,
        zone,
        multiInstance,
        PRESET_POSITION_STRAIGHT_UP,
        tempXPan,
        PRESET_POSITION_X_HIGH,
        "X HIGH"
    )
    SelectPositionMaster(lines, zone)
    AddLine(
        lines,
        "At Preset 2." .. tostring(PRESET_POSITION_STRAIGHT_LOW)
    )
    AddLine(lines, "Set Selection MAtricks \"XWings\" 3")
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan Thru $ABE_Pos_MinPan")
    AddLine(lines, "Reset Selection MAtricks")
    StorePreset(lines, PRESET_POSITION_FAN_3_LOW, "3 FAN LOW")
    SelectPositionMaster(lines, zone)
    AddLine(
        lines,
        "At Preset 2." .. tostring(PRESET_POSITION_STRAIGHT_MID)
    )
    AddLine(lines, "Set Selection MAtricks \"XWings\" 3")
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan Thru $ABE_Pos_MinPan")
    AddLine(lines, "Reset Selection MAtricks")
    StorePreset(lines, PRESET_POSITION_FAN_3_MID, "3 FAN MID")
    SelectPositionMaster(lines, zone)
    AddLine(
        lines,
        "At Preset 2." .. tostring(PRESET_POSITION_STRAIGHT_UP)
    )
    AddLine(lines, "Set Selection MAtricks \"XWings\" 3")
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan Thru $ABE_Pos_MinPan")
    AddLine(lines, "Reset Selection MAtricks")
    StorePreset(lines, PRESET_POSITION_FAN_3_HIGH, "3 FAN HIGH")
    AddLine(
        lines,
        (("Delete Preset 2." .. tostring(tempLowPan)) .. " Thru ") .. tostring(tempXPan)
    )
    AddLine(lines, "ClearAll")
end
local function BuildPositionMacroLines(discovery)
    local lines = {}
    AddLine(lines, "ClearAll")
    AddLine(lines, "Delete Preset 2.4 Thru 2.10")
    AddLine(lines, "Delete Preset 2.12 Thru 2.22")
    AddLine(lines, "SetUserVariable ABE_Pos_MinPanBase 0")
    AddLine(lines, "SetUserVariable ABE_Pos_MaxPan (Max Pan)")
    AddLine(lines, "SetUserVariable ABE_Pos_MinPan -$ABE_Pos_MaxPan$ABE_Pos_MinPanBase")
    do
        local z = 0
        while z < #discovery.zones do
            BuildZoneContribution(lines, discovery.zones[z + 1])
            z = z + 1
        end
    end
    StoreEmptyPreset(lines, PRESET_POSITION_BACKLIGHT, "BACKLIGHT")
    StoreEmptyPreset(lines, PRESET_POSITION_BACKLIGHT_2, "BACKLIGHT 2")
    StoreEmptyPreset(lines, PRESET_POSITION_SPECIAL_1, "SPECIAL 1")
    StoreEmptyPreset(lines, PRESET_POSITION_SPECIAL_2, "SPECIAL 2")
    AddLine(lines, "ClearAll")
    return lines
end
function ____exports.BuildPositionMacroPlan(discovery)
    return {
        discovery = discovery,
        macroNumber = ____exports.POSITION_MACRO_NUMBER,
        name = "ABE BUILD GLOBAL POSITIONS",
        lines = BuildPositionMacroLines(discovery)
    }
end
local function QuoteMacroCommand(command)
    local result = "'"
    do
        local i = 0
        while i < #command do
            result = result .. (__TS__StringCharAt(command, i) == "'" and "''" or __TS__StringCharAt(command, i))
            i = i + 1
        end
    end
    return result .. "'"
end
function ____exports.BuildPositionMacroCreationCommands(plan)
    local commands = {}
    commands[#commands + 1] = ("Store Macro " .. tostring(plan.macroNumber)) .. " /Overwrite"
    commands[#commands + 1] = ((("Label Macro " .. tostring(plan.macroNumber)) .. " \"") .. EscapeCommandString(plan.name)) .. "\""
    do
        local i = 0
        while i < #plan.lines do
            local n = i + 1
            commands[#commands + 1] = (("Store Macro " .. tostring(plan.macroNumber)) .. ".") .. tostring(n)
            commands[#commands + 1] = (((("Set Macro " .. tostring(plan.macroNumber)) .. ".") .. tostring(n)) .. " Property \"Command\" ") .. QuoteMacroCommand(plan.lines[i + 1].command)
            if plan.lines[i + 1].wait ~= nil then
                commands[#commands + 1] = (((("Set Macro " .. tostring(plan.macroNumber)) .. ".") .. tostring(n)) .. " Property \"Wait\" ") .. tostring(plan.lines[i + 1].wait)
            end
            i = i + 1
        end
    end
    return commands
end
function ____exports.CreatePositionMacro(plan)
    local commands = ____exports.BuildPositionMacroCreationCommands(plan)
    Echo(((("[ABE] MACRO BUILD -> " .. plan.name) .. " (#") .. tostring(plan.macroNumber)) .. ")")
    do
        local i = 0
        while i < #commands do
            do
                local function ____catch(err)
                    Echo("[ABE] MACRO ERROR -> " .. commands[i + 1])
                    return true, false
                end
                local ____try, ____hasReturned, ____returnValue = pcall(function()
                    Cmd(commands[i + 1])
                    Echo("[ABE] MACRO OK -> " .. commands[i + 1])
                end)
                if not ____try then
                    ____hasReturned, ____returnValue = ____catch(____hasReturned)
                end
                if ____hasReturned then
                    return ____returnValue
                end
            end
            i = i + 1
        end
    end
    return true
end
function ____exports.BuildAndCreatePositionMacro(discovery)
    return ____exports.CreatePositionMacro(____exports.BuildPositionMacroPlan(discovery))
end
return ____exports
 end,
["ABE_Showfile.Core.Registry"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringCharAt = ____lualib.__TS__StringCharAt
local __TS__StringSubstring = ____lualib.__TS__StringSubstring
local __TS__StringCharCodeAt = ____lualib.__TS__StringCharCodeAt
local __TS__StringSplit = ____lualib.__TS__StringSplit
local ____exports = {}
____exports.ABE_REGISTRY_VERSION = "2"
____exports.ABE_REGISTRY_INDEX_VAR = "ABE_Registry_Index"
____exports.ABE_REGISTRY_VERSION_VAR = "ABE_Registry_Version"
____exports.ABE_REGISTRY_PREFIX = "ABE_Registry_"
local function IsAlphaNumeric(char)
    local code = string.byte(char, 1) or 0 / 0
    return code >= 48 and code <= 57 or code >= 65 and code <= 90 or code >= 97 and code <= 122
end
local function SanitizeIdPart(value)
    local result = ""
    do
        local i = 0
        while i < #value do
            local char = string.upper(__TS__StringCharAt(value, i))
            result = result .. (IsAlphaNumeric(char) and char or "_")
            i = i + 1
        end
    end
    local start = 0
    while start < #result and __TS__StringCharAt(result, start) == "_" do
        start = start + 1
    end
    local ____end = #result
    while ____end > start and __TS__StringCharAt(result, ____end - 1) == "_" do
        ____end = ____end - 1
    end
    return __TS__StringSubstring(result, start, ____end)
end
--- Patch fixture names are instance names, e.g. "MAC Viper 1", "Pointe 1"
-- or "BMFL Spot 1". Registry identity must describe the logical fixture type,
-- not the physical instance number. Only a trailing numeric token is removed.
function ____exports.NormalizeFixtureTypeName(value)
    local ____end = #value
    while ____end > 0 and __TS__StringCharAt(value, ____end - 1) == " " do
        ____end = ____end - 1
    end
    local startDigits = ____end
    while startDigits > 0 do
        local code = __TS__StringCharCodeAt(value, startDigits - 1)
        if code < 48 or code > 57 then
            break
        end
        startDigits = startDigits - 1
    end
    if startDigits == ____end then
        return __TS__StringSubstring(value, 0, ____end)
    end
    if startDigits > 0 and __TS__StringCharAt(value, startDigits - 1) == " " then
        return __TS__StringSubstring(value, 0, startDigits - 1)
    end
    return __TS__StringSubstring(value, 0, ____end)
end
local function GetStablePresetFixtureName(value)
    local normalized = ____exports.NormalizeFixtureTypeName(value)
    local upper = string.upper(normalized)
    if (string.find(upper, "MAC ", nil, true) or 0) - 1 == 0 then
        return __TS__StringSubstring(upper, 4)
    end
    return upper
end
local function Pad2(value)
    if value < 10 then
        return "0" .. tostring(value)
    end
    return tostring(value)
end
local function GetStablePresetName(entry)
    if entry.type ~= "PRESET" then
        return entry.name
    end
    local fixtureName = GetStablePresetFixtureName(entry.fixtureType)
    local prefix = (string.upper(entry.zone) .. " ") .. fixtureName
    if (string.find(entry.attribute, "Gobo", nil, true) or 0) - 1 == 0 and (string.find(entry.attribute, "Pos", nil, true) or 0) - 1 < 0 then
        local wheel = __TS__StringSubstring(entry.attribute, 4)
        return (((prefix .. " G") .. wheel) .. "-") .. Pad2(entry.logicalIndex)
    end
    if (string.find(entry.attribute, "Gobo", nil, true) or 0) - 1 == 0 and (string.find(entry.attribute, "Pos", nil, true) or 0) - 1 >= 0 then
        local wheel = __TS__StringSubstring(entry.attribute, 4, #entry.attribute - 3)
        local marker = " ROT "
        local markerIndex = (string.find(entry.name, marker, nil, true) or 0) - 1
        local slot = markerIndex >= 0 and __TS__StringSubstring(entry.name, markerIndex + #marker) or ""
        if #slot > 0 then
            return (((prefix .. " G") .. wheel) .. marker) .. slot
        end
    end
    if entry.attribute == "Zoom" or entry.attribute == "Frost" or entry.attribute == "Prism" then
        return (prefix .. " ") .. entry.name
    end
    return entry.name
end
local function QuoteGlobalVar(value)
    local result = ""
    do
        local i = 0
        while i < #value do
            local char = __TS__StringCharAt(value, i)
            if char == "\\" then
                result = result .. "\\\\"
            elseif char == "\"" then
                result = result .. "\\\""
            else
                result = result .. char
            end
            i = i + 1
        end
    end
    return result
end
local function ReadGlobalVar(name)
    do
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local value = GetVar(
                GlobalVars(),
                name
            )
            if value ~= nil and value ~= nil then
                return true, tostring(value)
            end
        end)
        if ____try and ____hasReturned then
            return ____returnValue
        end
    end
    return ""
end
local function WriteGlobalVar(name, value)
    Cmd(((("SetGlobalVar \"" .. QuoteGlobalVar(name)) .. "\" \"") .. QuoteGlobalVar(value)) .. "\"")
end
local function EnsureRegistryVersion()
    local currentVersion = ReadGlobalVar(____exports.ABE_REGISTRY_VERSION_VAR)
    if currentVersion == ____exports.ABE_REGISTRY_VERSION then
        return
    end
    WriteGlobalVar(____exports.ABE_REGISTRY_INDEX_VAR, "")
    WriteGlobalVar(____exports.ABE_REGISTRY_VERSION_VAR, ____exports.ABE_REGISTRY_VERSION)
end
function ____exports.BuildRegistryId(zoneKey, fixtureType, group, objectType, logicalName)
    return (((((((SanitizeIdPart(zoneKey) .. "_") .. SanitizeIdPart(____exports.NormalizeFixtureTypeName(fixtureType))) .. "_") .. SanitizeIdPart(group)) .. "_") .. SanitizeIdPart(objectType)) .. "_") .. SanitizeIdPart(logicalName)
end
function ____exports.RegisterObject(entry)
    EnsureRegistryVersion()
    local normalizedFixtureType = ____exports.NormalizeFixtureTypeName(entry.fixtureType)
    local stableName = GetStablePresetName(entry)
    local id = SanitizeIdPart(entry.id)
    local key = ____exports.ABE_REGISTRY_PREFIX .. id
    local payload = table.concat(
        {
            ____exports.ABE_REGISTRY_VERSION,
            entry.type,
            entry.number,
            entry.zone,
            normalizedFixtureType,
            entry.group,
            entry.attribute,
            tostring(entry.logicalIndex),
            stableName
        },
        "|"
    )
    WriteGlobalVar(key, payload)
    if entry.type == "PRESET" and #stableName > 0 then
        Cmd(((("Label Preset " .. entry.number) .. " \"") .. stableName) .. "\"")
    end
    local currentIndex = ReadGlobalVar(____exports.ABE_REGISTRY_INDEX_VAR)
    local ids = #currentIndex > 0 and __TS__StringSplit(currentIndex, ",") or ({})
    local exists = false
    do
        local i = 0
        while i < #ids do
            if ids[i + 1] == id then
                exists = true
                break
            end
            i = i + 1
        end
    end
    if not exists then
        ids[#ids + 1] = id
    end
    WriteGlobalVar(
        ____exports.ABE_REGISTRY_INDEX_VAR,
        table.concat(ids, ",")
    )
end
function ____exports.ResolveObjectNumber(id)
    local sanitized = SanitizeIdPart(id)
    local payload = ReadGlobalVar(____exports.ABE_REGISTRY_PREFIX .. sanitized)
    if #payload == 0 then
        return ""
    end
    local fields = __TS__StringSplit(payload, "|")
    if #fields < 3 then
        return ""
    end
    return fields[3]
end
function ____exports.GetRegistryIds()
    local value = ReadGlobalVar(____exports.ABE_REGISTRY_INDEX_VAR)
    if #value == 0 then
        return {}
    end
    return __TS__StringSplit(value, ",")
end
function ____exports.DebugRegistry()
    local ids = ____exports.GetRegistryIds()
    Echo("[ABE] =======================================")
    Echo("[ABE] ABE OBJECT REGISTRY")
    Echo("[ABE] VERSION=" .. ____exports.ABE_REGISTRY_VERSION)
    Echo("[ABE] ENTRIES=" .. tostring(#ids))
    Echo("[ABE] =======================================")
    do
        local i = 0
        while i < #ids do
            local id = ids[i + 1]
            local payload = ReadGlobalVar(____exports.ABE_REGISTRY_PREFIX .. id)
            Echo((("[ABE] " .. id) .. " -> ") .. payload)
            i = i + 1
        end
    end
    Echo("[ABE] =======================================")
end
return ____exports
 end,
["ABE_Showfile.plugin"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__ArrayIsArray = ____lualib.__TS__ArrayIsArray
local __TS__StringSubstring = ____lualib.__TS__StringSubstring
local ____Discovery = require("ABE_Showfile.Fixtures.Discovery")
local DiscoverPatch = ____Discovery.DiscoverPatch
local DebugSubfixtures = ____Discovery.DebugSubfixtures
local ____ConfigUI = require("ABE_Showfile.Core.ConfigUI")
local SetupConfigCallbacks = ____ConfigUI.SetupConfigCallbacks
local ____ConfigUI = require("ABE_Showfile.Groups.ConfigUI")
local SetupGroupConfigCallbacks = ____ConfigUI.SetupGroupConfigCallbacks
local ShowGroupConfigUI = ____ConfigUI.ShowGroupConfigUI
local ____Manager = require("ABE_Showfile.Groups.Manager")
local BuildGroups = ____Manager.BuildGroups
local ____Dimmer = require("ABE_Showfile.Presets.Dimmer")
local BuildDimmerCapturePlan = ____Dimmer.BuildDimmerCapturePlan
local ____Beam = require("ABE_Showfile.Presets.Beam")
local BuildBeamCapturePlan = ____Beam.BuildBeamCapturePlan
local ____Gobo = require("ABE_Showfile.Presets.Gobo")
local BuildGoboPresetPlan = ____Gobo.BuildGoboPresetPlan
local BuildGoboRotationPresetPlan = ____Gobo.BuildGoboRotationPresetPlan
local ReportGoboPresetPlan = ____Gobo.ReportGoboPresetPlan
local DebugGoboChannelSetPlan = ____Gobo.DebugGoboChannelSetPlan
local ExecuteGoboPresetBuild = ____Gobo.ExecuteGoboPresetBuild
local ____Definitions = require("ABE_Showfile.Presets.Definitions")
local GetPositionDefinitions = ____Definitions.GetPositionDefinitions
local ____Position = require("ABE_Showfile.Presets.Position")
local BuildReferencePositionCaptureStep = ____Position.BuildReferencePositionCaptureStep
local ____Numbers = require("ABE_Showfile.Presets.Numbers")
local GetGlobalPositionPresetNumber = ____Numbers.GetGlobalPositionPresetNumber
local ____Builder = require("ABE_Showfile.Presets.Builder")
local ExecutePresetCapturePlan = ____Builder.ExecutePresetCapturePlan
local ____PositionMacro = require("ABE_Showfile.Presets.PositionMacro")
local BuildAndCreatePositionMacro = ____PositionMacro.BuildAndCreatePositionMacro
local ____Registry = require("ABE_Showfile.Core.Registry")
local BuildRegistryId = ____Registry.BuildRegistryId
local DebugRegistry = ____Registry.DebugRegistry
local RegisterObject = ____Registry.RegisterObject
local function ReportDiscovery(discovery)
    Echo("[ABE] =======================================")
    Echo("[ABE] DISCOVERY REPORT")
    Echo("[ABE] =======================================")
    do
        local i = 0
        while i < #discovery.zones do
            local zone = discovery.zones[i + 1].zone
            local cells = 0
            do
                local f = 0
                while f < #discovery.zones[i + 1].fixtures do
                    cells = cells + discovery.zones[i + 1].fixtures[f + 1].subfixtureCount
                    f = f + 1
                end
            end
            Echo(((((((("[ABE] " .. zone.key) .. " ") .. zone.name) .. " -> ") .. tostring(#discovery.zones[i + 1].fixtures)) .. " fixtures / ") .. tostring(cells)) .. " cells")
            i = i + 1
        end
    end
    Echo("[ABE] TOTAL CELLS -> " .. tostring(discovery.totalSubfixtures))
end
local function TestDimmerPresetBuild(discovery)
    Echo("[ABE] ================================")
    Echo("[ABE] DIMMER PRESET BUILD TEST")
    Echo("[ABE] ================================")
    do
        local z = 0
        while z < #discovery.zones do
            do
                local fixtures = discovery.zones[z + 1].fixtures
                if #fixtures == 0 then
                    goto __continue9
                end
                local steps = BuildDimmerCapturePlan(fixtures[1])
                do
                    local i = 0
                    while i < #steps do
                        Echo((("[ABE] " .. discovery.zones[z + 1].zone.key) .. " -> ") .. steps[i + 1].name)
                        Echo("[ABE]   STORE: " .. tostring(steps[i + 1].storeCommand))
                        i = i + 1
                    end
                end
            end
            ::__continue9::
            z = z + 1
        end
    end
end
local function TestBeamPresetBuild(discovery)
    Echo("[ABE] =======================================")
    Echo("[ABE] BEAM PRESET PLAN / READ-ONLY TEST")
    Echo("[ABE] =======================================")
    Echo("[ABE] VALUES: ZOOM 0/50/100, FROST 0/100, PRISM 0/100")
    Echo("[ABE] ATTRIBUTE NAMES COME FROM DISCOVERY")
    Echo("[ABE] =======================================")
    local planned = 0
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                if #zone.fixtures == 0 then
                    goto __continue15
                end
                local fixture = zone.fixtures[1]
                local steps = BuildBeamCapturePlan(fixture)
                Echo(((((("[ABE] " .. zone.zone.key) .. " ") .. fixture.name) .. " -> ") .. tostring(#steps)) .. " beam presets")
                do
                    local i = 0
                    while i < #steps do
                        Echo("[ABE]   " .. steps[i + 1].name)
                        Echo("[ABE]     VALUE: " .. tostring(steps[i + 1].valueCommand))
                        Echo("[ABE]     STORE: " .. tostring(steps[i + 1].storeCommand))
                        i = i + 1
                    end
                end
                planned = planned + #steps
            end
            ::__continue15::
            z = z + 1
        end
    end
    Echo("[ABE] =======================================")
    Echo("[ABE] BEAM PLAN COMPLETE -> write operations=" .. tostring(planned))
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE")
    Echo("[ABE] =======================================")
end
local function GetPresetNumberFromStoreCommand(command)
    local value = __TS__ArrayIsArray(command) and (#command > 0 and command[1] or "") or command
    local marker = "Store Preset 3."
    local start = (string.find(value, marker, nil, true) or 0) - 1
    if start < 0 then
        return ""
    end
    local valueStart = start + #marker
    local valueEnd = (string.find(
        value,
        " \"",
        math.max(valueStart + 1, 1),
        true
    ) or 0) - 1
    if valueEnd < 0 then
        return ""
    end
    return "3." .. __TS__StringSubstring(value, valueStart, valueEnd)
end
local function RegisterBeamPresetPlan(discovery)
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                if #zone.fixtures == 0 then
                    goto __continue24
                end
                local fixture = zone.fixtures[1]
                local steps = BuildBeamCapturePlan(fixture)
                do
                    local i = 0
                    while i < #steps do
                        local step = steps[i + 1]
                        local id = BuildRegistryId(
                            zone.zone.key,
                            fixture.name,
                            "MASTER",
                            "PRESET",
                            step.key
                        )
                        local ____temp_1
                        if (string.find(step.key, "ZOOM", nil, true) or 0) - 1 == 0 then
                            ____temp_1 = fixture.capabilities.zoomAttribute
                        else
                            local ____temp_0
                            if (string.find(step.key, "FROST", nil, true) or 0) - 1 == 0 then
                                ____temp_0 = fixture.capabilities.frostAttribute
                            else
                                ____temp_0 = fixture.capabilities.prismAttribute
                            end
                            ____temp_1 = ____temp_0
                        end
                        local attribute = ____temp_1
                        RegisterObject({
                            id = id,
                            type = "PRESET",
                            number = GetPresetNumberFromStoreCommand(step.storeCommand),
                            zone = zone.zone.key,
                            fixtureType = fixture.name,
                            group = "MASTER",
                            attribute = attribute ~= nil and attribute or "",
                            logicalIndex = i,
                            name = step.name
                        })
                        i = i + 1
                    end
                end
            end
            ::__continue24::
            z = z + 1
        end
    end
end
local function TestBeamPresetBuildExecute(discovery)
    Echo("[ABE] =======================================")
    Echo("[ABE] BEAM PRESET BUILD EXECUTE")
    Echo("[ABE] =======================================")
    Cmd("ClearAll")
    local totalCreated = 0
    local totalFailed = 0
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                if #zone.fixtures == 0 then
                    goto __continue30
                end
                local fixture = zone.fixtures[1]
                local steps = BuildBeamCapturePlan(fixture)
                if #steps == 0 then
                    Echo(("[ABE] " .. zone.zone.key) .. " -> no Beam-capable attributes detected")
                    goto __continue30
                end
                Echo(((("[ABE] BUILD " .. zone.zone.key) .. " -> ") .. tostring(#steps)) .. " beam presets")
                local result = ExecutePresetCapturePlan(steps)
                totalCreated = totalCreated + result.executed
                totalFailed = totalFailed + result.failed
            end
            ::__continue30::
            z = z + 1
        end
    end
    RegisterBeamPresetPlan(discovery)
    Cmd("ClearAll")
    Echo("[ABE] =======================================")
    Echo((("[ABE] BEAM PRESET BUILD COMPLETE -> executed=" .. tostring(totalCreated)) .. " failed=") .. tostring(totalFailed))
    Echo("[ABE] REGISTRY UPDATED")
    Echo("[ABE] =======================================")
end
local function TestGoboPresetBuild(discovery)
    Echo("[ABE] =======================================")
    Echo("[ABE] GOBO PRESET PLAN / READ-ONLY TEST")
    Echo("[ABE] =======================================")
    Echo("[ABE] IMPORTANT: NO GOBO OBJECTS ARE CREATED")
    Echo("[ABE] =======================================")
    local planned = 0
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                if #zone.fixtures == 0 then
                    goto __continue35
                end
                local fixture = zone.fixtures[1]
                local plan = BuildGoboPresetPlan(fixture)
                ReportGoboPresetPlan(fixture)
                planned = planned + #plan
            end
            ::__continue35::
            z = z + 1
        end
    end
    Echo("[ABE] =======================================")
    Echo("[ABE] GOBO PLAN COMPLETE -> write operations=" .. tostring(planned))
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE")
    Echo("[ABE] =======================================")
end
local function RegisterGoboPresetPlan(discovery)
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                if #zone.fixtures == 0 then
                    goto __continue39
                end
                local fixture = zone.fixtures[1]
                local steps = BuildGoboPresetPlan(fixture)
                do
                    local i = 0
                    while i < #steps do
                        local step = steps[i + 1]
                        local logicalName = (step.attribute .. "_") .. tostring(step.index)
                        local id = BuildRegistryId(
                            zone.zone.key,
                            fixture.name,
                            "MASTER",
                            "PRESET",
                            logicalName
                        )
                        RegisterObject({
                            id = id,
                            type = "PRESET",
                            number = "3." .. tostring(step.presetNumber),
                            zone = zone.zone.key,
                            fixtureType = fixture.name,
                            group = "MASTER",
                            attribute = step.attribute,
                            logicalIndex = step.index,
                            name = step.name
                        })
                        i = i + 1
                    end
                end
            end
            ::__continue39::
            z = z + 1
        end
    end
end
local function RegisterGoboRotationPresetPlan(discovery)
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                if #zone.fixtures == 0 then
                    goto __continue45
                end
                local fixture = zone.fixtures[1]
                local steps = BuildGoboRotationPresetPlan(fixture)
                do
                    local i = 0
                    while i < #steps do
                        local step = steps[i + 1]
                        local id = BuildRegistryId(
                            zone.zone.key,
                            fixture.name,
                            "MASTER",
                            "PRESET",
                            step.name
                        )
                        RegisterObject({
                            id = id,
                            type = "PRESET",
                            number = "3." .. tostring(step.presetNumber),
                            zone = zone.zone.key,
                            fixtureType = fixture.name,
                            group = "MASTER",
                            attribute = step.attribute,
                            logicalIndex = step.index,
                            name = step.name
                        })
                        i = i + 1
                    end
                end
            end
            ::__continue45::
            z = z + 1
        end
    end
end
local function TestGoboPresetBuildExecute(discovery)
    Echo("[ABE] =======================================")
    Echo("[ABE] GOBO PRESET BUILD EXECUTE")
    Echo("[ABE] =======================================")
    Echo("[ABE] WRITES LOGICAL GOBO PRESETS ONLY")
    Echo("[ABE] ROTATION IS NOT WRITTEN YET")
    Echo("[ABE] =======================================")
    Cmd("ClearAll")
    local totalCreated = 0
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                if #zone.fixtures == 0 then
                    goto __continue51
                end
                local fixture = zone.fixtures[1]
                local plan = BuildGoboPresetPlan(fixture)
                if #plan == 0 then
                    goto __continue51
                end
                Echo((((("[ABE] BUILD " .. zone.zone.key) .. " -> ") .. tostring(#plan)) .. " gobo presets starting at 3.") .. tostring(plan[1].presetNumber))
                totalCreated = totalCreated + ExecuteGoboPresetBuild(fixture)
            end
            ::__continue51::
            z = z + 1
        end
    end
    RegisterGoboPresetPlan(discovery)
    Cmd("ClearAll")
    Echo("[ABE] =======================================")
    Echo("[ABE] GOBO PRESET BUILD COMPLETE -> created=" .. tostring(totalCreated))
    Echo("[ABE] REGISTRY UPDATED")
    Echo("[ABE] =======================================")
end
local function TestGoboRotationPlaceholderBuild(discovery)
    Echo("[ABE] =======================================")
    Echo("[ABE] GOBO ROTATION PLACEHOLDER BUILD")
    Echo("[ABE] =======================================")
    Echo("[ABE] SLOTS: STOP / SLOW / MID / FAST / SYMMETRICAL")
    Echo("[ABE] VALUES: EMPTY - NO ROTATION VALUE IS GUESSED")
    Echo("[ABE] ONE SET OF FIVE PER DETECTED GOBOXPOS WHEEL")
    Echo("[ABE] =======================================")
    Cmd("ClearAll")
    local totalCreated = 0
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                if #zone.fixtures == 0 then
                    goto __continue56
                end
                local fixture = zone.fixtures[1]
                local steps = BuildGoboRotationPresetPlan(fixture)
                if #steps == 0 then
                    Echo(("[ABE] " .. zone.zone.key) .. " -> no GoboXPos rotation channels detected")
                    goto __continue56
                end
                Echo(((("[ABE] BUILD " .. zone.zone.key) .. " -> ") .. tostring(#steps)) .. " rotation placeholders")
                do
                    local i = 0
                    while i < #steps do
                        local step = steps[i + 1]
                        Echo((("[ABE]   CREATE 3." .. tostring(step.presetNumber)) .. " -> ") .. step.name)
                        Echo("[ABE]     VALUE: EMPTY")
                        Echo("[ABE]     STORE: " .. step.storeCommand)
                        Cmd("ClearAll")
                        Cmd(step.storeCommand)
                        totalCreated = totalCreated + 1
                        i = i + 1
                    end
                end
            end
            ::__continue56::
            z = z + 1
        end
    end
    RegisterGoboRotationPresetPlan(discovery)
    Cmd("ClearAll")
    Echo("[ABE] =======================================")
    Echo("[ABE] GOBO ROTATION PLACEHOLDER BUILD COMPLETE -> created=" .. tostring(totalCreated))
    Echo("[ABE] REGISTRY UPDATED")
    Echo("[ABE] =======================================")
end
local function TestGlobalPositionBuildPlan(discovery)
    Echo("[ABE] =======================================")
    Echo("[ABE] GLOBAL POSITION BUILD PLAN")
    Echo("[ABE] SELECTION: ZONE MASTER GROUP")
    Echo("[ABE] CALIBRATION: 1 STRAIGHT LOW / 2 STRAIGHT MID / 3 STRAIGHT HIGH / 11 CENTER MID")
    Echo("[ABE] =======================================")
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                local fixtures = zone.fixtures
                if #fixtures == 0 then
                    goto __continue63
                end
                local definitions = GetPositionDefinitions(fixtures[1])
                do
                    local d = 0
                    while d < #definitions do
                        do
                            local definition = definitions[d + 1]
                            if not definition.enabled then
                                goto __continue66
                            end
                            local presetNumber = GetGlobalPositionPresetNumber(definition.offset)
                            if presetNumber == 1 or presetNumber == 2 or presetNumber == 3 or presetNumber == 11 then
                                Echo(((("[ABE] " .. zone.zone.key) .. " -> ") .. definition.name) .. " = USER CALIBRATION / PRESERVE")
                                goto __continue66
                            end
                            local step = BuildReferencePositionCaptureStep(fixtures, definition, presetNumber)
                            Echo((("[ABE] " .. zone.zone.key) .. " -> ") .. definition.name)
                            Echo("[ABE]   SELECT: " .. step.selectionCommand)
                            Echo("[ABE]   VALUE: " .. tostring(step.valueCommand))
                            Echo("[ABE]   STORE: " .. tostring(step.storeCommand))
                        end
                        ::__continue66::
                        d = d + 1
                    end
                end
            end
            ::__continue63::
            z = z + 1
        end
    end
    Cmd("ClearAll")
end
local function TestDerivedGlobalPositionBuildExecute(discovery)
    Echo("[ABE] =======================================")
    Echo("[ABE] DERIVED GLOBAL POSITION BUILD EXECUTE")
    Echo("[ABE] SELECTION: ZONE MASTER GROUP")
    Echo("[ABE] KEEPING CALIBRATION PRESETS 1 / 2 / 3 / 11")
    Echo("[ABE] =======================================")
    Cmd("ClearAll")
    local totalExecuted = 0
    local totalFailed = 0
    do
        local z = 0
        while z < #discovery.zones do
            do
                local zone = discovery.zones[z + 1]
                local fixtures = zone.fixtures
                if #fixtures == 0 then
                    goto __continue71
                end
                local definitions = GetPositionDefinitions(fixtures[1])
                do
                    local d = 0
                    while d < #definitions do
                        do
                            local definition = definitions[d + 1]
                            if not definition.enabled then
                                goto __continue74
                            end
                            local presetNumber = GetGlobalPositionPresetNumber(definition.offset)
                            if presetNumber == 1 or presetNumber == 2 or presetNumber == 3 or presetNumber == 11 then
                                goto __continue74
                            end
                            local step = BuildReferencePositionCaptureStep(fixtures, definition, presetNumber)
                            local result = ExecutePresetCapturePlan({step})
                            totalExecuted = totalExecuted + result.executed
                            totalFailed = totalFailed + result.failed
                        end
                        ::__continue74::
                        d = d + 1
                    end
                end
            end
            ::__continue71::
            z = z + 1
        end
    end
    Cmd("ClearAll")
    Echo((("[ABE] POSITION BUILD COMPLETE -> executed=" .. tostring(totalExecuted)) .. " failed=") .. tostring(totalFailed))
end
local function TestPositionMacroBuild(discovery)
    Echo("[ABE] POSITION MACRO BUILD")
    BuildAndCreatePositionMacro(discovery)
end
local function Main(displayHandle, argument, ...)
    Echo(": =======================================")
    Echo(": ABE SHOWFILE")
    Echo(": =======================================")
    local signalTable = select(3, ...)
    local pluginComponent = select(4, ...)
    SetupConfigCallbacks(signalTable, pluginComponent)
    SetupGroupConfigCallbacks(signalTable, pluginComponent)
    local discovery = DiscoverPatch()
    if discovery == nil then
        return
    end
    local dbg = GetVar(
        GlobalVars(),
        "ABE_Debug"
    )
    if dbg == "1" then
        Echo("[ABE] DEBUG subfixture probe ON")
        DebugSubfixtures()
        return
    end
    if dbg == "2" then
        TestDimmerPresetBuild(discovery)
        return
    end
    if dbg == "3" then
        TestGlobalPositionBuildPlan(discovery)
        return
    end
    if dbg == "4" then
        TestDerivedGlobalPositionBuildExecute(discovery)
        return
    end
    if dbg == "5" then
        TestPositionMacroBuild(discovery)
        return
    end
    if dbg == "6" then
        TestPositionMacroBuild(discovery)
        return
    end
    if dbg == "7" then
        TestGoboPresetBuild(discovery)
        return
    end
    if dbg == "8" then
        DebugGoboChannelSetPlan()
        return
    end
    if dbg == "9" then
        TestGoboPresetBuildExecute(discovery)
        return
    end
    if dbg == "10" then
        TestGoboRotationPlaceholderBuild(discovery)
        return
    end
    if dbg == "11" then
        DebugRegistry()
        return
    end
    if dbg == "12" then
        TestBeamPresetBuild(discovery)
        return
    end
    if dbg == "13" then
        TestBeamPresetBuildExecute(discovery)
        return
    end
    ShowGroupConfigUI(
        discovery,
        function(_config, _zoneId)
            BuildGroups(discovery)
        end
    )
end
return Main
 end,
["ABE_Showfile.Core.Logger"] = function(...) 
local ____exports = {}
function ____exports.Log(message)
    Echo("[ABE] " .. message)
end
function ____exports.LogSeparator()
    Echo("--------------------------------")
end
return ____exports
 end,
["ABE_Showfile.Core.Numbers"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__NumberIsInteger = ____lualib.__TS__NumberIsInteger
local Error = ____lualib.Error
local RangeError = ____lualib.RangeError
local ReferenceError = ____lualib.ReferenceError
local SyntaxError = ____lualib.SyntaxError
local TypeError = ____lualib.TypeError
local URIError = ____lualib.URIError
local __TS__New = ____lualib.__TS__New
local ____exports = {}
function ____exports.GetZoneNumber(zone, offset)
    if not __TS__NumberIsInteger(offset) then
        error(
            __TS__New(Error, "[ABE] Number offset must be an integer."),
            0
        )
    end
    local number = zone.start + offset
    if number < zone.start or number > zone["end"] then
        error(
            __TS__New(
                Error,
                (((((("[ABE] Number " .. tostring(number)) .. " is outside zone ") .. zone.key) .. " range ") .. tostring(zone.start)) .. "-") .. tostring(zone["end"])
            ),
            0
        )
    end
    return number
end
function ____exports.IsZoneNumber(zone, number)
    return __TS__NumberIsInteger(number) and number >= zone.start and number <= zone["end"]
end
function ____exports.GetZoneOffset(zone, number)
    if not ____exports.IsZoneNumber(zone, number) then
        error(
            __TS__New(
                Error,
                ((("[ABE] Number " .. tostring(number)) .. " does not belong to zone ") .. zone.key) .. "."
            ),
            0
        )
    end
    return number - zone.start
end
return ____exports
 end,
["ABE_Showfile.Fixtures.Manager"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringTrim = ____lualib.__TS__StringTrim
local Error = ____lualib.Error
local RangeError = ____lualib.RangeError
local ReferenceError = ____lualib.ReferenceError
local SyntaxError = ____lualib.SyntaxError
local TypeError = ____lualib.TypeError
local URIError = ____lualib.URIError
local __TS__New = ____lualib.__TS__New
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Fixtures.Numbers")
local GetGroupingFixtureNumber = ____Numbers.GetGroupingFixtureNumber
local GetFixtureNumber = ____Numbers.GetFixtureNumber
local ____Types = require("ABE_Showfile.Fixtures.Types")
local CreateEmptyCapabilities = ____Types.CreateEmptyCapabilities
local function CreateEmptyFixtureProfile()
    return {
        multiInstance = false,
        hierarchical = false,
        leafCount = 1,
        maxDepth = 0,
        domainKeys = {},
        domains = {},
        leafAddresses = {}
    }
end
local function CreateEmptyFixturePosition()
    return {
        x = nil,
        y = nil,
        z = nil,
        rotX = nil,
        rotY = nil,
        rotZ = nil,
        available = false
    }
end
function ____exports.CreateGroupingFixture(zone)
    return {
        number = GetGroupingFixtureNumber(zone),
        name = zone.name,
        zone = zone
    }
end
function ____exports.CreateFixture(zone, offset, name)
    local cleanName = __TS__StringTrim(name)
    if #cleanName == 0 then
        error(
            __TS__New(Error, "[ABE] Fixture name cannot be empty."),
            0
        )
    end
    local fixtureNumber = GetFixtureNumber(zone, offset)
    return {
        number = fixtureNumber,
        name = cleanName,
        zone = zone,
        parentNumber = GetGroupingFixtureNumber(zone),
        subfixtures = {{
            cell = 1,
            parentNumber = fixtureNumber,
            address = tostring(fixtureNumber),
            depth = 0,
            isLeaf = true
        }},
        subfixtureCount = 1,
        capabilities = CreateEmptyCapabilities(),
        channelCount = 0,
        profile = CreateEmptyFixtureProfile(),
        position = CreateEmptyFixturePosition()
    }
end
return ____exports
 end,
["ABE_Showfile.Fixtures.index"] = function(...) 
local ____exports = {}
do
    local ____export = require("ABE_Showfile.Fixtures.Types")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Fixtures.Numbers")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Fixtures.Manager")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Fixtures.Patch")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Fixtures.Capabilities")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Fixtures.Discovery")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
return ____exports
 end,
["ABE_Showfile.Groups.FixtureOddEven"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringCharAt = ____lualib.__TS__StringCharAt
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Groups.Numbers")
local GROUP_ROLE_FIX_ODD = ____Numbers.GROUP_ROLE_FIX_ODD
local GROUP_ROLE_FIX_EVEN = ____Numbers.GROUP_ROLE_FIX_EVEN
local GetZoneGroupNumber = ____Numbers.GetZoneGroupNumber
local ____Config = require("ABE_Showfile.Groups.Config")
local IsGroupEnabled = ____Config.IsGroupEnabled
local ResolveGroupName = ____Config.ResolveGroupName
local function EscapeCommandString(value)
    local result = ""
    do
        local i = 0
        while i < #value do
            local character = __TS__StringCharAt(value, i)
            if character == "\\" then
                result = result .. "\\\\"
            elseif character == "\"" then
                result = result .. "\\\""
            else
                result = result .. character
            end
            i = i + 1
        end
    end
    return result
end
local function StoreFixtureGroup(group, selection)
    if not IsGroupEnabled(group.zone.id, group.role, group.domain) then
        Echo("[ABE] Group disabled -> " .. group.name)
        return false
    end
    group.name = ResolveGroupName(group.zone.id, group.role, group.name, group.domain)
    if #selection == 0 then
        Echo(((("[ABE] " .. group.zone.key) .. " group ") .. group.name) .. " skipped: empty selection.")
        return false
    end
    Echo((((("[ABE] Building Group " .. tostring(group.number)) .. " ") .. group.name) .. " -> selection: ") .. selection)
    Cmd("ClearAll")
    Cmd(selection)
    Cmd(((("Store Group " .. tostring(group.number)) .. " \"") .. EscapeCommandString(group.name)) .. "\" /Overwrite")
    Cmd("ClearAll")
    return true
end
local function GetFixtureSelection(fixtures, odd)
    local numbers = {}
    do
        local i = 0
        while i < #fixtures do
            if i % 2 == 0 == odd then
                numbers[#numbers + 1] = tostring(fixtures[i + 1].number)
            end
            i = i + 1
        end
    end
    if #numbers == 0 then
        return ""
    end
    return "Fixture " .. table.concat(numbers, " + ")
end
local function CreateGroupModel(zone, number, name, fixtures, role)
    return {
        number = number,
        name = name,
        zone = zone,
        fixtures = fixtures,
        role = role
    }
end
function ____exports.BuildFixtureOddEvenGroups(discovery)
    local groups = {}
    do
        local i = 0
        while i < #discovery.zones do
            do
                local discoveredZone = discovery.zones[i + 1]
                local zone = discoveredZone.zone
                local fixtures = discoveredZone.fixtures
                if #fixtures == 0 then
                    goto __continue19
                end
                local odd = CreateGroupModel(
                    zone,
                    GetZoneGroupNumber(zone, GROUP_ROLE_FIX_ODD),
                    zone.name .. " FIX ODD",
                    fixtures,
                    "FIX_ODD"
                )
                groups[#groups + 1] = odd
                StoreFixtureGroup(
                    odd,
                    GetFixtureSelection(fixtures, true)
                )
                local even = CreateGroupModel(
                    zone,
                    GetZoneGroupNumber(zone, GROUP_ROLE_FIX_EVEN),
                    zone.name .. " FIX EVEN",
                    fixtures,
                    "FIX_EVEN"
                )
                groups[#groups + 1] = even
                StoreFixtureGroup(
                    even,
                    GetFixtureSelection(fixtures, false)
                )
            end
            ::__continue19::
            i = i + 1
        end
    end
    return groups
end
return ____exports
 end,
["ABE_Showfile.Groups.index"] = function(...) 
local ____exports = {}
do
    local ____export = require("ABE_Showfile.Groups.Types")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Groups.Manager")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Groups.Numbers")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Groups.FixtureOddEven")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Groups.PositionGroups")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Groups.Config")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Groups.ConfigUI")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
return ____exports
 end,
["ABE_Showfile.Core.index"] = function(...) 
local ____exports = {}
do
    local ____export = require("ABE_Showfile.Core.Zones")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Core.Logger")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Core.Numbers")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Core.Registry")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Core.ConfigUI")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Core.UI.Append")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Core.UI.Types")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Core.UI.Builder")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Core.UI.Object")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Fixtures.index")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Groups.index")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
return ____exports
 end,
["ABE_Showfile.Presets.Manager"] = function(...) 
local ____exports = {}
local ____Definitions = require("ABE_Showfile.Presets.Definitions")
local GetPositionDefinitions = ____Definitions.GetPositionDefinitions
local ____Numbers = require("ABE_Showfile.Presets.Numbers")
local GetGlobalPositionPresetNumber = ____Numbers.GetGlobalPositionPresetNumber
local GetZonePresetNumber = ____Numbers.GetZonePresetNumber
local PRESET_POSITION_STRAIGHT_LOW = ____Numbers.PRESET_POSITION_STRAIGHT_LOW
local PRESET_POSITION_STRAIGHT_MID = ____Numbers.PRESET_POSITION_STRAIGHT_MID
local PRESET_POSITION_STRAIGHT_UP = ____Numbers.PRESET_POSITION_STRAIGHT_UP
local PRESET_POSITION_CENTER_MID = ____Numbers.PRESET_POSITION_CENTER_MID
local ____Position = require("ABE_Showfile.Presets.Position")
local BuildPositionCaptureStep = ____Position.BuildPositionCaptureStep
local BuildReferencePositionCaptureStep = ____Position.BuildReferencePositionCaptureStep
local ____Dimmer = require("ABE_Showfile.Presets.Dimmer")
local BuildDimmerCapturePlan = ____Dimmer.BuildDimmerCapturePlan
local ____Beam = require("ABE_Showfile.Presets.Beam")
local BuildBeamCapturePlan = ____Beam.BuildBeamCapturePlan
local ____Builder = require("ABE_Showfile.Presets.Builder")
local ExecutePresetCapturePlan = ____Builder.ExecutePresetCapturePlan
local ____PositionResolver = require("ABE_Showfile.Presets.PositionResolver")
local ResolvePositionPreset = ____PositionResolver.ResolvePositionPreset
local function IsPositionCalibrationPreset(number)
    return number == PRESET_POSITION_STRAIGHT_LOW or number == PRESET_POSITION_STRAIGHT_MID or number == PRESET_POSITION_STRAIGHT_UP or number == PRESET_POSITION_CENTER_MID
end
function ____exports.BuildPresetPlan(fixture)
    local definitions = GetPositionDefinitions(fixture)
    return {fixture = fixture, definitions = definitions}
end
function ____exports.GetPresetNumber(fixture, definition)
    if definition.category == "POSITION" then
        return GetGlobalPositionPresetNumber(definition.offset)
    end
    return GetZonePresetNumber(fixture.zone, definition.offset)
end
function ____exports.PreparePresetBuild(fixture)
    local plan = ____exports.BuildPresetPlan(fixture)
    local presetNumbers = {}
    do
        local i = 0
        while i < #plan.definitions do
            local definition = plan.definitions[i + 1]
            if definition.enabled then
                presetNumbers[#presetNumbers + 1] = ____exports.GetPresetNumber(fixture, definition)
            end
            i = i + 1
        end
    end
    return {fixtureNumber = fixture.number, presetNumbers = presetNumbers, created = 0}
end
function ____exports.BuildPositionCapturePlan(fixture)
    local plan = ____exports.BuildPresetPlan(fixture)
    local steps = {}
    do
        local i = 0
        while i < #plan.definitions do
            do
                local definition = plan.definitions[i + 1]
                if not definition.enabled then
                    goto __continue12
                end
                local presetNumber = ____exports.GetPresetNumber(fixture, definition)
                if IsPositionCalibrationPreset(presetNumber) then
                    goto __continue12
                end
                steps[#steps + 1] = BuildPositionCaptureStep(fixture, definition, presetNumber)
            end
            ::__continue12::
            i = i + 1
        end
    end
    return steps
end
--- Build derived GLOBAL position presets from the four direct calibration
-- presets: STRAIGHT LOW/MID/HIGH and CENTER MID.
-- 
-- The calibration presets themselves are user-maintained per Zone Master Group
-- with /Merge and are never recreated here.
function ____exports.BuildReferencePositionCapturePlan(fixtures)
    local steps = {}
    if #fixtures == 0 then
        return steps
    end
    local definitions = GetPositionDefinitions(fixtures[1])
    do
        local d = 0
        while d < #definitions do
            do
                local definition = definitions[d + 1]
                if not definition.enabled then
                    goto __continue18
                end
                local presetNumber = GetGlobalPositionPresetNumber(definition.offset)
                if IsPositionCalibrationPreset(presetNumber) then
                    goto __continue18
                end
                local targets = ResolvePositionPreset(fixtures, definition.key)
                steps[#steps + 1] = BuildReferencePositionCaptureStep(fixtures, definition, presetNumber, targets)
            end
            ::__continue18::
            d = d + 1
        end
    end
    return steps
end
function ____exports.ExecuteReferencePositionPresetBuild(fixtures)
    local steps = ____exports.BuildReferencePositionCapturePlan(fixtures)
    Echo(((("[ABE] EXECUTE DERIVED GLOBAL POSITION PRESETS -> " .. tostring(#fixtures)) .. " fixtures / ") .. tostring(#steps)) .. " steps")
    return ExecutePresetCapturePlan(steps)
end
function ____exports.ExecutePositionPresetBuild(fixture)
    local steps = ____exports.BuildPositionCapturePlan(fixture)
    Echo(((("[ABE] EXECUTE POSITION PRESETS -> " .. fixture.name) .. " / ") .. tostring(#steps)) .. " derived steps")
    return ExecutePresetCapturePlan(steps)
end
function ____exports.BuildDimmerPresetPlan(fixture)
    return BuildDimmerCapturePlan(fixture)
end
function ____exports.ExecuteDimmerPresetBuild(fixture)
    local steps = ____exports.BuildDimmerPresetPlan(fixture)
    Echo(((("[ABE] EXECUTE DIMMER PRESETS -> " .. fixture.name) .. " / ") .. tostring(#steps)) .. " steps")
    return ExecutePresetCapturePlan(steps)
end
function ____exports.BuildBeamPresetPlan(fixture)
    return BuildBeamCapturePlan(fixture)
end
function ____exports.ExecuteBeamPresetBuild(fixture)
    local steps = ____exports.BuildBeamPresetPlan(fixture)
    Echo(((("[ABE] EXECUTE BEAM PRESETS -> " .. fixture.name) .. " / ") .. tostring(#steps)) .. " steps")
    return ExecutePresetCapturePlan(steps)
end
function ____exports.ReportPresetPlan(fixture)
    local plan = ____exports.BuildPresetPlan(fixture)
    Echo("[ABE] PRESET PLAN -> " .. fixture.name)
    do
        local i = 0
        while i < #plan.definitions do
            local definition = plan.definitions[i + 1]
            Echo((((("[ABE]   " .. definition.category) .. " / ") .. definition.name) .. " -> ") .. tostring(____exports.GetPresetNumber(fixture, definition)))
            i = i + 1
        end
    end
end
function ____exports.ReportPositionCapturePlan(fixture)
    local steps = ____exports.BuildPositionCapturePlan(fixture)
    Echo("[ABE] POSITION CAPTURE PLAN -> " .. fixture.name)
    do
        local i = 0
        while i < #steps do
            Echo((("[ABE]   " .. steps[i + 1].name) .. " -> ") .. steps[i + 1].storeCommand)
            i = i + 1
        end
    end
end
return ____exports
 end,
["ABE_Showfile.Presets.PositionEngine"] = function(...) 
local ____exports = {}
local ____PositionResolver = require("ABE_Showfile.Presets.PositionResolver")
local ResolvePositionPreset = ____PositionResolver.ResolvePositionPreset
local function IsAutomaticKey(key)
    return key == "DOWN" or key == "MID" or key == "UP" or key == "FAN_IN" or key == "FAN_OUT" or key == "CENTER" or key == "X" or key == "FAN_3"
end
local function ResolveFan3(fixtures)
    local center = {x = 0, y = 0, z = 0}
    local count = 0
    do
        local i = 0
        while i < #fixtures do
            do
                local p = fixtures[i + 1].position
                if not p.available or p.x == nil or p.y == nil or p.z == nil then
                    goto __continue5
                end
                center.x = center.x + p.x
                center.y = center.y + p.y
                center.z = center.z + p.z
                count = count + 1
            end
            ::__continue5::
            i = i + 1
        end
    end
    if count == 0 then
        return {}
    end
    center.x = center.x / count
    center.y = center.y / count
    center.z = center.z / count
    local result = {}
    do
        local i = 0
        while i < #fixtures do
            do
                local p = fixtures[i + 1].position
                if not p.available or p.x == nil or p.y == nil or p.z == nil then
                    goto __continue9
                end
                local side = i % 3
                local targetX = center.x
                local targetY = center.y
                if side == 0 then
                    targetX = center.x - 1
                elseif side == 2 then
                    targetX = center.x + 1
                else
                    targetY = center.y + 1
                end
                result[#result + 1] = {fixtureNumber = fixtures[i + 1].number, key = "FAN_3", point = {x = targetX, y = targetY, z = center.z}}
            end
            ::__continue9::
            i = i + 1
        end
    end
    return result
end
--- Build one position definition for a complete fixture set.
-- FAN_3 intentionally operates on the whole set, not on one fixture.
function ____exports.BuildPositionEngineResult(fixtures, definition)
    local resolved = {}
    if #fixtures == 0 then
        return {
            fixtures = fixtures,
            definition = definition,
            resolved = resolved,
            requiresCalibration = false,
            automatic = IsAutomaticKey(definition.key)
        }
    end
    if definition.key == "FAN_3" then
        resolved = ResolveFan3(fixtures)
    elseif definition.key == "SOLO_1" or definition.key == "SOLO_2" then
        resolved = {}
    else
        resolved = ResolvePositionPreset(fixtures, definition.key)
    end
    return {
        fixtures = fixtures,
        definition = definition,
        resolved = resolved,
        requiresCalibration = #resolved > 0,
        automatic = IsAutomaticKey(definition.key)
    }
end
--- Compatibility helper for callers that operate on one fixture.
function ____exports.BuildSingleFixturePositionEngineResult(fixture, definition)
    return ____exports.BuildPositionEngineResult({fixture}, definition)
end
function ____exports.ReportPositionEngineResult(result)
    Echo("[ABE] POSITION ENGINE RESULT -> " .. result.definition.name)
    Echo((((((("[ABE]   fixtures=" .. tostring(#result.fixtures)) .. " automatic=") .. tostring(result.automatic)) .. " calibration=") .. tostring(result.requiresCalibration)) .. " targets=") .. tostring(#result.resolved))
end
return ____exports
 end,
["ABE_Showfile.Presets.index"] = function(...) 
local ____exports = {}
do
    local ____export = require("ABE_Showfile.Presets.Types")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.Numbers")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.Definitions")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.Dimmer")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.Position")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.PositionGeometry")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.PositionResolver")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.PositionCalibration")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.PositionEngine")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.Builder")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
do
    local ____export = require("ABE_Showfile.Presets.Manager")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
return ____exports
 end,
}
local ____entry = require("ABE_Showfile.plugin", ...)
if type(____entry) == "table" and ____entry.Main ~= nil then
    return ____entry.Main
end
return ____entry