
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
    local zoneCount = GetStoredZoneCount()
    local zones = {}
    do
        local id = MinZoneId
        while id <= zoneCount do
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
    local currentZones = ____exports.LoadZones()
    if #currentZones >= MaxZoneId then
        return nil
    end
    local newId = #currentZones + 1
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
    local currentZones = ____exports.LoadZones()
    if #currentZones <= MinZoneId then
        return false
    end
    local removedZone = currentZones[#currentZones]
    local newCount = removedZone.id - 1
    local result = SetVar(
        GlobalVars(),
        ZoneCountVariable,
        newCount
    )
    if not result then
        return false
    end
    DelVar(
        GlobalVars(),
        ZoneOverridePrefix .. removedZone.key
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
        strobe = false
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
        strobe = target.strobe or source.strobe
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
    return {
        number = GetFixtureNumber(zone, offset),
        name = cleanName,
        zone = zone,
        parentNumber = GetGroupingFixtureNumber(zone),
        subfixtures = {{
            cell = 1,
            parentNumber = GetGroupingFixtureNumber(zone),
            address = tostring(GetFixtureNumber(zone, offset))
        }},
        subfixtureCount = 1,
        capabilities = CreateEmptyCapabilities(),
        channelCount = 0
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
        return
    end
    if ContainsAttribute(name, {"frost"}) then
        caps.frost = true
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
                local channel = channels[i + 1]
                local name = GetUIChannelAttributeName(channel)
                if name == nil then
                    goto __continue27
                end
                checked = checked + 1
                ____exports.ApplyAttributeName(caps, name)
            end
            ::__continue27::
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
        local function ____catch(err)
            channels = {}
        end
        local ____try, ____hasReturned = pcall(function()
            local returned = GetUIChannels(fixture, true)
            if __TS__ArrayIsArray(returned) then
                channels = returned
            end
        end)
        if not ____try then
            ____catch(____hasReturned)
        end
    end
    local checked = DetectFromChannels(channels, caps)
    return {caps = caps, channels = checked}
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
local ____Validation = require("ABE_Showfile.Fixtures.Validation")
local ValidateDiscovery = ____Validation.ValidateDiscovery
local DebugValidation = ____Validation.DebugValidation
function ____exports.GetZoneSubfixtureCount(discoveredZone)
    local total = 0
    do
        local i = 0
        while i < #discoveredZone.fixtures do
            total = total + discoveredZone.fixtures[i + 1].subfixtureCount
            i = i + 1
        end
    end
    return total
end
local function CreateGroupingModel(zone)
    return {
        number = GetGroupingFixtureNumber(zone),
        name = zone.name,
        zone = zone
    }
end
function ____exports.DebugSubfixtures()
    Echo("[ABE] =======================================")
    Echo("[ABE] >>> CHILDREN TREE TEST <<<")
    Echo("[ABE] =======================================")
    local testIndices = {
        511,
        512,
        513,
        527,
        528
    }
    do
        local t = 0
        while t < #testIndices do
            local index = testIndices[t + 1]
            local sf = nil
            do
                local function ____catch(err)
                    sf = nil
                end
                local ____try, ____hasReturned = pcall(function()
                    sf = GetSubfixture(index)
                end)
                if not ____try then
                    ____catch(____hasReturned)
                end
            end
            if sf == nil or sf == nil then
                Echo(("[ABE] INDEX " .. tostring(index)) .. " -> NIL")
            else
                Echo("[ABE] =======================================")
                Echo((((("[ABE] OBJECT index=" .. tostring(index)) .. " no=") .. tostring(sf.no)) .. " name=") .. tostring(sf.name))
                local children = nil
                local childrenError = false
                do
                    local function ____catch(err)
                        childrenError = true
                        Echo("[ABE] GetObjectChildren ERROR")
                    end
                    local ____try, ____hasReturned = pcall(function()
                        children = GetObjectChildren(sf)
                    end)
                    if not ____try then
                        ____catch(____hasReturned)
                    end
                end
                if not childrenError then
                    if children == nil or children == nil then
                        Echo("[ABE] children = NIL")
                    else
                        local count = 0
                        for key in pairs(children) do
                            count = count + 1
                            local child = nil
                            do
                                local function ____catch(err)
                                    child = nil
                                end
                                local ____try, ____hasReturned = pcall(function()
                                    child = children[key]
                                end)
                                if not ____try then
                                    ____catch(____hasReturned)
                                end
                            end
                            if child == nil or child == nil then
                                Echo(("[ABE] child key=" .. tostring(key)) .. " = NIL")
                            else
                                local childNo = "-"
                                local childName = "-"
                                local childFid = "-"
                                local childIndex = "-"
                                do
                                    pcall(function()
                                        childNo = tostring(child.no)
                                    end)
                                end
                                do
                                    pcall(function()
                                        childName = tostring(child.name)
                                    end)
                                end
                                do
                                    pcall(function()
                                        childFid = tostring(child.fid)
                                    end)
                                end
                                do
                                    pcall(function()
                                        childIndex = tostring(child.index)
                                    end)
                                end
                                Echo((((((((("[ABE] child key=" .. tostring(key)) .. " no=") .. childNo) .. " name=") .. childName) .. " fid=") .. childFid) .. " index=") .. childIndex)
                            end
                        end
                        Echo("[ABE] CHILDREN COUNT=" .. tostring(count))
                    end
                end
            end
            t = t + 1
        end
    end
    Echo("[ABE] =======================================")
    Echo("[ABE] >>> CHILDREN TREE TEST END <<<")
    Echo("[ABE] =======================================")
end
local function BuildSubfixtures(fixtureHandle, number)
    local subfixtures = {}
    local total = 0
    do
        local function ____catch(err)
            total = 0
        end
        local ____try, ____hasReturned = pcall(function()
            total = GetSubfixtureCount()
        end)
        if not ____try then
            ____catch(____hasReturned)
        end
    end
    if total <= 0 then
        subfixtures[#subfixtures + 1] = {
            cell = 1,
            parentNumber = number,
            address = tostring(number)
        }
        return subfixtures
    end
    local matched = 0
    do
        local i = 0
        while i < total do
            do
                local sf = nil
                do
                    local function ____catch(err)
                        sf = nil
                    end
                    local ____try, ____hasReturned = pcall(function()
                        sf = GetSubfixture(i)
                    end)
                    if not ____try then
                        ____catch(____hasReturned)
                    end
                end
                if sf == nil then
                    goto __continue30
                end
                local belongs = false
                do
                    pcall(function()
                        local parent = sf.fixture
                        if parent ~= nil then
                            local parentNo = parent.no
                            if type(parentNo) == "number" and parentNo == number then
                                belongs = true
                            end
                        end
                    end)
                end
                if not belongs then
                    local sfNumber = nil
                    do
                        local function ____catch(err)
                            sfNumber = nil
                        end
                        local ____try, ____hasReturned = pcall(function()
                            sfNumber = sf.no
                        end)
                        if not ____try then
                            ____catch(____hasReturned)
                        end
                    end
                    if type(sfNumber) == "number" and sfNumber == number then
                        belongs = true
                    end
                end
                if belongs then
                    matched = matched + 1
                end
            end
            ::__continue30::
            i = i + 1
        end
    end
    if matched <= 1 then
        subfixtures[#subfixtures + 1] = {
            cell = 1,
            parentNumber = number,
            address = tostring(number)
        }
        return subfixtures
    end
    do
        local cell = 1
        while cell <= matched do
            subfixtures[#subfixtures + 1] = {
                cell = cell,
                parentNumber = number,
                address = (tostring(number) .. ".") .. tostring(cell)
            }
            cell = cell + 1
        end
    end
    return subfixtures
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
    return {
        number = number,
        name = name,
        zone = zone,
        parentNumber = GetGroupingFixtureNumber(zone),
        subfixtures = subfixtures,
        subfixtureCount = #subfixtures,
        capabilities = capability.caps,
        channelCount = capability.channels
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
    local zoneSubfixtures = 0
    do
        local i = 0
        while i < #children do
            do
                local fixture = DiscoverFixture(zone, children[i + 1])
                if fixture == nil then
                    goto __continue52
                end
                discoveredFixtures[#discoveredFixtures + 1] = fixture
                zoneSubfixtures = zoneSubfixtures + fixture.subfixtureCount
                Echo(((((((("[ABE] " .. zone.key) .. " fixture: ") .. tostring(fixture.number)) .. " ") .. fixture.name) .. " (") .. tostring(fixture.subfixtureCount)) .. " cells)")
            end
            ::__continue52::
            i = i + 1
        end
    end
    return {zone = zone, grouping = grouping, fixtures = discoveredFixtures}
end
function ____exports.DiscoverPatch()
    Echo("[ABE] ================================")
    Echo("[ABE] PATCH DISCOVERY")
    Echo("[ABE] ================================")
    local context = GetPatchContext()
    if context == nil then
        Echo("[ABE] Patch discovery failed.")
        return nil
    end
    Echo("[ABE] Patch: " .. tostring(context.patch))
    Echo("[ABE] Stage 1: " .. tostring(context.stage))
    Echo("[ABE] Stage 1.Fixtures OK")
    local zones = LoadZones()
    local discoveredZones = {}
    local totalSubfixtures = 0
    do
        local i = 0
        while i < #zones do
            local discovered = DiscoverZone(context.fixtures, zones[i + 1])
            discoveredZones[#discoveredZones + 1] = discovered
            do
                local j = 0
                while j < #discovered.fixtures do
                    totalSubfixtures = totalSubfixtures + discovered.fixtures[j + 1].subfixtureCount
                    j = j + 1
                end
            end
            i = i + 1
        end
    end
    Echo("[ABE] ================================")
    Echo("[ABE] DISCOVERY COMPLETE")
    Echo("[ABE] ================================")
    do
        local i = 0
        while i < #discoveredZones do
            local discovered = discoveredZones[i + 1]
            Echo(((((((("[ABE] " .. discovered.zone.key) .. " ") .. discovered.zone.name) .. " -> ") .. tostring(#discovered.fixtures)) .. " fixtures / ") .. tostring(____exports.GetZoneSubfixtureCount(discovered))) .. " cells")
            i = i + 1
        end
    end
    local validation = ValidateDiscovery({zones = discoveredZones, totalSubfixtures = totalSubfixtures})
    DebugValidation(validation)
    return {zones = discoveredZones, totalSubfixtures = totalSubfixtures}
end
function ____exports.GetZone(discovery, zoneId)
    do
        local i = 0
        while i < #discovery.zones do
            if discovery.zones[i + 1].zone.id == zoneId then
                return discovery.zones[i + 1]
            end
            i = i + 1
        end
    end
    return nil
end
function ____exports.GetZoneFixtures(discovery, zoneId)
    local zone = ____exports.GetZone(discovery, zoneId)
    if zone == nil then
        return {}
    end
    return zone.fixtures
end
function ____exports.GetFixture(discovery, number)
    do
        local i = 0
        while i < #discovery.zones do
            local fixtures = discovery.zones[i + 1].fixtures
            do
                local j = 0
                while j < #fixtures do
                    if fixtures[j + 1].number == number then
                        return fixtures[j + 1]
                    end
                    j = j + 1
                end
            end
            i = i + 1
        end
    end
    return nil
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
["ABE_Showfile.Groups.Types"] = function(...) 
local ____exports = {}
return ____exports
 end,
["ABE_Showfile.Groups.Numbers"] = function(...) 
local ____exports = {}
____exports.GROUP_ROLE_GRID = 0
____exports.GROUP_ROLE_LINEAR = 1
____exports.GROUP_ROLE_SYM = 2
____exports.GROUP_ROLE_ODD = 3
____exports.GROUP_ROLE_EVEN = 4
____exports.GROUP_ROLE_SPECIAL_1 = 5
____exports.GROUP_ROLE_SPECIAL_2 = 6
____exports.GROUP_PIXEL_START = 10
____exports.GROUP_RING_START = 100
function ____exports.GetZoneGroupNumber(zone, roleOffset)
    return zone.start + roleOffset
end
function ____exports.GetPixelGroupNumber(zone, pixelIndex)
    return zone.start + ____exports.GROUP_PIXEL_START + pixelIndex
end
function ____exports.GetRingGroupNumber(zone, ringIndex)
    return zone.start + ____exports.GROUP_RING_START + ringIndex
end
return ____exports
 end,
["ABE_Showfile.Groups.Manager"] = function(...) 
local ____lualib = require("lualib_bundle")
local __TS__StringCharAt = ____lualib.__TS__StringCharAt
local ____exports = {}
local ____Numbers = require("ABE_Showfile.Groups.Numbers")
local GROUP_ROLE_GRID = ____Numbers.GROUP_ROLE_GRID
local GROUP_ROLE_LINEAR = ____Numbers.GROUP_ROLE_LINEAR
local GROUP_ROLE_SYM = ____Numbers.GROUP_ROLE_SYM
local GROUP_ROLE_ODD = ____Numbers.GROUP_ROLE_ODD
local GROUP_ROLE_EVEN = ____Numbers.GROUP_ROLE_EVEN
local GROUP_ROLE_SPECIAL_1 = ____Numbers.GROUP_ROLE_SPECIAL_1
local GROUP_ROLE_SPECIAL_2 = ____Numbers.GROUP_ROLE_SPECIAL_2
local GetZoneGroupNumber = ____Numbers.GetZoneGroupNumber
local GetPixelGroupNumber = ____Numbers.GetPixelGroupNumber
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
local function GetFixtureSelection(fixtures)
    if #fixtures == 0 then
        return ""
    end
    local parts = {}
    do
        local i = 0
        while i < #fixtures do
            parts[#parts + 1] = tostring(fixtures[i + 1].number)
            i = i + 1
        end
    end
    return table.concat(parts, " + ")
end
local function GetCellSelection(fixture, cell)
    do
        local i = 0
        while i < #fixture.subfixtures do
            local sub = fixture.subfixtures[i + 1]
            if sub.cell == cell then
                return sub.address
            end
            i = i + 1
        end
    end
    return tostring(fixture.number)
end
local function StoreGroup(group, selection)
    if #selection == 0 then
        Echo(((("[ABE] " .. group.zone.key) .. " group ") .. group.name) .. " skipped: empty selection.")
        return false
    end
    local escapedName = EscapeCommandString(group.name)
    Echo((((("[ABE] Building Group " .. tostring(group.number)) .. " ") .. group.name) .. " -> selection: ") .. selection)
    Cmd("ClearAll")
    Cmd("Fixture " .. selection)
    Cmd(((("Store Group " .. tostring(group.number)) .. " \"") .. escapedName) .. "\" /Overwrite")
    Cmd("ClearAll")
    Echo(("[ABE] Group " .. tostring(group.number)) .. " stored.")
    return true
end
local function StoreEmptyGroup(group)
    local escapedName = EscapeCommandString(group.name)
    Echo(((("[ABE] Creating empty Group " .. tostring(group.number)) .. " ") .. group.name) .. " (placeholder)")
    Cmd("ClearAll")
    Cmd(((("Store Group " .. tostring(group.number)) .. " \"") .. escapedName) .. "\" /Overwrite")
    Cmd("ClearAll")
    Echo(("[ABE] Empty Group " .. tostring(group.number)) .. " stored.")
    return true
end
local function CreateGroupModel(zone, number, name, fixtures, role, cell, ring)
    return {
        number = number,
        name = name,
        zone = zone,
        fixtures = fixtures,
        role = role,
        cell = cell,
        ring = ring
    }
end
local function MakeBaseGroup(zone, role, roleOffset, fixtures, suffix)
    return CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, roleOffset),
        (zone.name .. " ") .. suffix,
        fixtures,
        role
    )
end
local function BuildZoneBaseGroups(discoveredZone, groups)
    local zone = discoveredZone.zone
    local fixtures = discoveredZone.fixtures
    if #fixtures == 0 then
        return
    end
    local allSelection = GetFixtureSelection(fixtures)
    local gridGroup = MakeBaseGroup(
        zone,
        "GRID",
        GROUP_ROLE_GRID,
        fixtures,
        "GRID"
    )
    groups[#groups + 1] = gridGroup
    StoreGroup(gridGroup, allSelection)
    local linearGroup = MakeBaseGroup(
        zone,
        "LINEAR",
        GROUP_ROLE_LINEAR,
        fixtures,
        "LINEAR"
    )
    groups[#groups + 1] = linearGroup
    StoreGroup(linearGroup, allSelection)
    local symGroup = MakeBaseGroup(
        zone,
        "SYM",
        GROUP_ROLE_SYM,
        fixtures,
        "SYM"
    )
    groups[#groups + 1] = symGroup
    StoreGroup(symGroup, allSelection)
    local odd = {}
    local even = {}
    do
        local i = 0
        while i < #fixtures do
            if i % 2 == 0 then
                odd[#odd + 1] = fixtures[i + 1]
            else
                even[#even + 1] = fixtures[i + 1]
            end
            i = i + 1
        end
    end
    local oddGroup = MakeBaseGroup(
        zone,
        "ODD",
        GROUP_ROLE_ODD,
        odd,
        "ODD"
    )
    groups[#groups + 1] = oddGroup
    if #odd > 0 then
        StoreGroup(
            oddGroup,
            GetFixtureSelection(odd)
        )
    end
    local evenGroup = MakeBaseGroup(
        zone,
        "EVEN",
        GROUP_ROLE_EVEN,
        even,
        "EVEN"
    )
    groups[#groups + 1] = evenGroup
    if #even > 0 then
        StoreGroup(
            evenGroup,
            GetFixtureSelection(even)
        )
    end
    local special1 = MakeBaseGroup(
        zone,
        "SPECIAL_1",
        GROUP_ROLE_SPECIAL_1,
        {},
        "SPECJALNE 1"
    )
    groups[#groups + 1] = special1
    StoreEmptyGroup(special1)
    local special2 = MakeBaseGroup(
        zone,
        "SPECIAL_2",
        GROUP_ROLE_SPECIAL_2,
        {},
        "SPECJALNE 2"
    )
    groups[#groups + 1] = special2
    StoreEmptyGroup(special2)
end
local function BuildZonePixelGroups(discoveredZone, groups)
    local zone = discoveredZone.zone
    local fixtures = discoveredZone.fixtures
    local pixelIndex = 0
    do
        local i = 0
        while i < #fixtures do
            do
                local fixture = fixtures[i + 1]
                if fixture.subfixtureCount <= 1 then
                    goto __continue31
                end
                do
                    local cell = 1
                    while cell <= fixture.subfixtureCount do
                        do
                            local number = GetPixelGroupNumber(zone, pixelIndex)
                            local name = (fixture.name .. " PIX ") .. tostring(cell)
                            local selection = GetCellSelection(fixture, cell)
                            if #selection == 0 then
                                pixelIndex = pixelIndex + 1
                                goto __continue34
                            end
                            local group = CreateGroupModel(
                                zone,
                                number,
                                name,
                                {fixture},
                                "PIXEL",
                                cell
                            )
                            groups[#groups + 1] = group
                            StoreGroup(group, selection)
                            pixelIndex = pixelIndex + 1
                        end
                        ::__continue34::
                        cell = cell + 1
                    end
                end
            end
            ::__continue31::
            i = i + 1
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
            BuildZoneBaseGroups(discoveredZone, groups)
            BuildZonePixelGroups(discoveredZone, groups)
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
["ABE_Showfile.plugin"] = function(...) 
local ____Core = require("ABE_Showfile.Core.index")
local ShowConfigUI = ____Core.ShowConfigUI
local SetupConfigCallbacks = ____Core.SetupConfigCallbacks
local ____Discovery = require("ABE_Showfile.Fixtures.Discovery")
local DiscoverPatch = ____Discovery.DiscoverPatch
local GetZoneSubfixtureCount = ____Discovery.GetZoneSubfixtureCount
local DebugSubfixtures = ____Discovery.DebugSubfixtures
local ____Groups = require("ABE_Showfile.Groups.index")
local BuildGroups = ____Groups.BuildGroups
local pluginArgs = {...}
local pluginName = pluginArgs[1]
local componentName = pluginArgs[2]
local signalTable = pluginArgs[3]
local pluginComponent = pluginArgs[4]
local CapabilityLabels = {
    {
        "DIM",
        function(c) return c.dimmer end
    },
    {
        "PAN",
        function(c) return c.pan end
    },
    {
        "TILT",
        function(c) return c.tilt end
    },
    {
        "COL",
        function(c) return c.color end
    },
    {
        "ZOO",
        function(c) return c.zoom end
    },
    {
        "FOC",
        function(c) return c.focus end
    },
    {
        "G1",
        function(c) return c.gobo1 end
    },
    {
        "G2",
        function(c) return c.gobo2 end
    },
    {
        "PRI",
        function(c) return c.prism end
    },
    {
        "FRO",
        function(c) return c.frost end
    },
    {
        "STR",
        function(c) return c.strobe end
    }
}
local function FormatCapabilities(caps)
    local parts = {}
    do
        local i = 0
        while i < #CapabilityLabels do
            local entry = CapabilityLabels[i + 1]
            if entry[2](caps) then
                parts[#parts + 1] = entry[1]
            end
            i = i + 1
        end
    end
    if #parts == 0 then
        return "(-)"
    end
    return table.concat(parts, " ")
end
local function ReportDiscovery(discovery)
    Echo("[ABE] ================================")
    Echo("[ABE] ABE DISCOVERY REPORT")
    Echo("[ABE] ================================")
    do
        local i = 0
        while i < #discovery.zones do
            local zone = discovery.zones[i + 1]
            Echo((((((("[ABE] " .. zone.zone.key) .. " ") .. zone.zone.name) .. "  fixtures=") .. tostring(#zone.fixtures)) .. "  cells=") .. tostring(GetZoneSubfixtureCount(zone)))
            do
                local j = 0
                while j < #zone.fixtures do
                    local fixture = zone.fixtures[j + 1]
                    Echo(((((((("[ABE]   " .. tostring(fixture.number)) .. "  ") .. fixture.name) .. "  cells=") .. tostring(fixture.subfixtureCount)) .. "  [") .. FormatCapabilities(fixture.capabilities)) .. "]")
                    j = j + 1
                end
            end
            i = i + 1
        end
    end
    Echo("[ABE] Total cells across patch: " .. tostring(discovery.totalSubfixtures))
    Echo("[ABE] ================================")
end
local function ReportGroups(groups)
    Echo("[ABE] ================================")
    Echo(("[ABE] GROUPS (" .. tostring(#groups)) .. ")")
    Echo("[ABE] ================================")
    do
        local i = 0
        while i < #groups do
            local group = groups[i + 1]
            Echo(((((("[ABE] " .. tostring(group.number)) .. "  ") .. group.name) .. "  [") .. group.role) .. "]")
            i = i + 1
        end
    end
end
local function Main(displayHandle, args)
    Echo("=====================================")
    Echo("ABE SHOWFILE")
    Echo("=====================================")
    SetupConfigCallbacks(signalTable, pluginComponent)
    Echo("[ABE] >>> DEBUG TEST <<<")
    DebugSubfixtures()
    Echo("[ABE] >>> DEBUG TEST END <<<")
    local dbg = GetVar(
        GlobalVars(),
        "ABE_Debug"
    )
    if dbg == "1" then
        Echo("[ABE] DEBUG subfixture probe ON")
        DebugSubfixtures()
    end
    local discovery = DiscoverPatch()
    if discovery == nil then
        Echo("[ABE] Patch discovery failed.")
        return
    end
    ReportDiscovery(discovery)
    local groups = BuildGroups(discovery)
    ReportGroups(groups)
    ShowConfigUI()
end
local ____exports = Main
return ____exports
 end,
}
local ____entry = require("ABE_Showfile.plugin", ...)
return ____entry
