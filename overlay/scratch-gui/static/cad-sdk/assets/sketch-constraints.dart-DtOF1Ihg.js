(function dartProgram(){function copyProperties(a,b){var t=Object.keys(a)
for(var s=0;s<t.length;s++){var r=t[s]
b[r]=a[r]}}function mixinPropertiesHard(a,b){var t=Object.keys(a)
for(var s=0;s<t.length;s++){var r=t[s]
if(!b.hasOwnProperty(r)){b[r]=a[r]}}}function mixinPropertiesEasy(a,b){Object.assign(b,a)}var z=function(){var t=function(){}
t.prototype={p:{}}
var s=new t()
if(!(Object.getPrototypeOf(s)&&Object.getPrototypeOf(s).p===t.prototype.p))return false
try{if(typeof navigator!="undefined"&&typeof navigator.userAgent=="string"&&navigator.userAgent.indexOf("Chrome/")>=0)return true
if(typeof version=="function"&&version.length==0){var r=version()
if(/^\d+\.\d+\.\d+\.\d+$/.test(r))return true}}catch(q){}return false}()
function inherit(a,b){a.prototype.constructor=a
a.prototype["$i"+a.name]=a
if(b!=null){if(z){Object.setPrototypeOf(a.prototype,b.prototype)
return}var t=Object.create(b.prototype)
copyProperties(a.prototype,t)
a.prototype=t}}function inheritMany(a,b){for(var t=0;t<b.length;t++){inherit(b[t],a)}}function mixinEasy(a,b){mixinPropertiesEasy(b.prototype,a.prototype)
a.prototype.constructor=a}function mixinHard(a,b){mixinPropertiesHard(b.prototype,a.prototype)
a.prototype.constructor=a}function lazy(a,b,c,d){var t=a
a[b]=t
a[c]=function(){if(a[b]===t){a[b]=d()}a[c]=function(){return this[b]}
return a[b]}}function lazyFinal(a,b,c,d){var t=a
a[b]=t
a[c]=function(){if(a[b]===t){var s=d()
if(a[b]!==t){A.iJ(b)}a[b]=s}var r=a[b]
a[c]=function(){return r}
return r}}function makeConstList(a,b){if(b!=null)A.d(a,b)
a.$flags=7
return a}function convertToFastObject(a){function t(){}t.prototype=a
new t()
return a}function convertAllToFastObject(a){for(var t=0;t<a.length;++t){convertToFastObject(a[t])}}var y=0
function instanceTearOffGetter(a,b){var t=null
return a?function(c){if(t===null)t=A.ex(b)
return new t(c,this)}:function(){if(t===null)t=A.ex(b)
return new t(this,null)}}function staticTearOffGetter(a){var t=null
return function(){if(t===null)t=A.ex(a).prototype
return t}}var x=0
function tearOffParameters(a,b,c,d,e,f,g,h,i,j){if(typeof h=="number"){h+=x}return{co:a,iS:b,iI:c,rC:d,dV:e,cs:f,fs:g,fT:h,aI:i||0,nDA:j}}function installStaticTearOff(a,b,c,d,e,f,g,h){var t=tearOffParameters(a,true,false,c,d,e,f,g,h,false)
var s=staticTearOffGetter(t)
a[b]=s}function installInstanceTearOff(a,b,c,d,e,f,g,h,i,j){c=!!c
var t=tearOffParameters(a,false,c,d,e,f,g,h,i,!!j)
var s=instanceTearOffGetter(c,t)
a[b]=s}function setOrUpdateInterceptorsByTag(a){var t=v.interceptorsByTag
if(!t){v.interceptorsByTag=a
return}copyProperties(a,t)}function setOrUpdateLeafTags(a){var t=v.leafTags
if(!t){v.leafTags=a
return}copyProperties(a,t)}function updateTypes(a){var t=v.types
var s=t.length
t.push.apply(t,a)
return s}function updateHolder(a,b){copyProperties(b,a)
return a}var hunkHelpers=function(){var t=function(a,b,c,d,e){return function(f,g,h,i){return installInstanceTearOff(f,g,a,b,c,d,[h],i,e,false)}},s=function(a,b,c,d){return function(e,f,g,h){return installStaticTearOff(e,f,a,b,c,[g],h,d)}}
return{inherit:inherit,inheritMany:inheritMany,mixin:mixinEasy,mixinHard:mixinHard,installStaticTearOff:installStaticTearOff,installInstanceTearOff:installInstanceTearOff,_instance_0u:t(0,0,null,["$0"],0),_instance_1u:t(0,1,null,["$1"],0),_instance_2u:t(0,2,null,["$2"],0),_instance_0i:t(1,0,null,["$0"],0),_instance_1i:t(1,1,null,["$1"],0),_instance_2i:t(1,2,null,["$2"],0),_static_0:s(0,null,["$0"],0),_static_1:s(1,null,["$1"],0),_static_2:s(2,null,["$2"],0),makeConstList:makeConstList,lazy:lazy,lazyFinal:lazyFinal,updateHolder:updateHolder,convertToFastObject:convertToFastObject,updateTypes:updateTypes,setOrUpdateInterceptorsByTag:setOrUpdateInterceptorsByTag,setOrUpdateLeafTags:setOrUpdateLeafTags}}()
function initializeDeferredHunk(a){x=v.types.length
a(hunkHelpers,v,w,$)}var J={
eB(a,b,c,d){return{i:a,p:b,e:c,x:d}},
dY(a){var t,s,r,q,p,o="_$dart_js",n=a[v.dispatchPropertyName]
if(n==null)if($.ez==null){A.ix()
n=a[v.dispatchPropertyName]}if(n!=null){t=n.p
if(!1===t)return n.i
if(!0===t)return a
s=Object.getPrototypeOf(a)
if(t===s)return n.i
if(n.e===s)throw A.b(A.f3("Return interceptor for "+A.j(t(a,n))))}r=a.constructor
if(r==null)q=null
else{p=$.dx
if(p==null)p=$.dx=A.dX(o)
q=r[p]}if(q!=null)return q
q=A.iC(a)
if(q!=null)return q
if(typeof a=="function")return B.W
t=Object.getPrototypeOf(a)
if(t==null)return B.z
if(t===Object.prototype)return B.z
if(typeof r=="function"){p=$.dx
if(p==null)p=$.dx=A.dX(o)
Object.defineProperty(r,p,{value:B.t,enumerable:false,writable:true,configurable:true})
return B.t}return B.t},
eR(a,b){if(a<0||a>4294967295)throw A.b(A.aa(a,0,4294967295,"length",null))
return J.h8(new Array(a),b)},
eS(a,b){if(a<0)throw A.b(A.l("Length must be a non-negative integer: "+a))
return A.d(new Array(a),b.h("k<0>"))},
ch(a,b){if(a<0)throw A.b(A.l("Length must be a non-negative integer: "+a))
return A.d(new Array(a),b.h("k<0>"))},
h8(a,b){var t=A.d(a,b.h("k<0>"))
t.$flags=1
return t},
aJ(a){if(typeof a=="number"){if(Math.floor(a)==a)return J.bj.prototype
return J.ci.prototype}if(typeof a=="string")return J.aP.prototype
if(a==null)return J.bk.prototype
if(typeof a=="boolean")return J.bi.prototype
if(Array.isArray(a))return J.k.prototype
if(typeof a!="object"){if(typeof a=="function")return J.a4.prototype
if(typeof a=="symbol")return J.aS.prototype
if(typeof a=="bigint")return J.aQ.prototype
return a}if(a instanceof A.r)return a
return J.dY(a)},
cF(a){if(typeof a=="string")return J.aP.prototype
if(a==null)return a
if(Array.isArray(a))return J.k.prototype
if(typeof a!="object"){if(typeof a=="function")return J.a4.prototype
if(typeof a=="symbol")return J.aS.prototype
if(typeof a=="bigint")return J.aQ.prototype
return a}if(a instanceof A.r)return a
return J.dY(a)},
at(a){if(a==null)return a
if(Array.isArray(a))return J.k.prototype
if(typeof a!="object"){if(typeof a=="function")return J.a4.prototype
if(typeof a=="symbol")return J.aS.prototype
if(typeof a=="bigint")return J.aQ.prototype
return a}if(a instanceof A.r)return a
return J.dY(a)},
it(a){if(a==null)return a
if(typeof a!="object"){if(typeof a=="function")return J.a4.prototype
if(typeof a=="symbol")return J.aS.prototype
if(typeof a=="bigint")return J.aQ.prototype
return a}if(a instanceof A.r)return a
return J.dY(a)},
au(a,b){if(a==null)return b==null
if(typeof a!="object")return b!=null&&a===b
return J.aJ(a).N(a,b)},
o(a,b){if(typeof b==="number")if(Array.isArray(a)||typeof a=="string"||A.iB(a,a[v.dispatchPropertyName]))if(b>>>0===b&&b<a.length)return a[b]
return J.cF(a).j(a,b)},
ec(a,b,c){return J.at(a).l(a,b,c)},
b4(a,b){return J.at(a).k(a,b)},
eG(a,b){return J.at(a).I(a,b)},
fR(a,b,c,d){return J.it(a).T(a,b,c,d)},
fS(a,b,c,d){return J.at(a).a2(a,b,c,d)},
U(a){return J.aJ(a).gu(a)},
fT(a){return J.cF(a).gF(a)},
fU(a){return J.at(a).gaU(a)},
b5(a){return J.at(a).gq(a)},
z(a){return J.cF(a).gm(a)},
fV(a){return J.aJ(a).gL(a)},
fW(a,b,c){return J.at(a).aV(a,b,c)},
fX(a,b){return J.at(a).b4(a,b)},
fY(a,b){return J.at(a).aZ(a,b)},
bW(a){return J.aJ(a).i(a)},
cf:function cf(){},
bi:function bi(){},
bk:function bk(){},
bm:function bm(){},
aj:function aj(){},
cn:function cn(){},
bE:function bE(){},
a4:function a4(){},
aQ:function aQ(){},
aS:function aS(){},
k:function k(a){this.$ti=a},
cg:function cg(){},
d9:function d9(a){this.$ti=a},
av:function av(a,b,c){var _=this
_.a=a
_.b=b
_.c=0
_.d=null
_.$ti=c},
bl:function bl(){},
bj:function bj(){},
ci:function ci(){},
aP:function aP(){}},A={ei:function ei(){},
eU(a){return new A.aT("Field '"+a+"' has been assigned during initialization.")},
ha(a){return new A.aT("Field '"+a+"' has not been initialized.")},
h9(a){return new A.aT("Field '"+a+"' has already been initialized.")},
an(a,b){a=a+b&536870911
a=a+((a&524287)<<10)&536870911
return a^a>>>6},
en(a){a=a+((a&67108863)<<3)&536870911
a^=a>>>11
return a+((a&16383)<<15)&536870911},
dU(a,b,c){return a},
eA(a){var t,s
for(t=$.T.length,s=0;s<t;++s)if(a===$.T[s])return!0
return!1},
ct(a,b,c,d){A.dn(b,"start")
if(c!=null){A.dn(c,"end")
if(b>c)A.W(A.aa(b,0,c,"start",null))}return new A.bC(a,b,c,d.h("bC<0>"))},
d8(){return new A.bB("No element")},
aT:function aT(a){this.a=a},
dp:function dp(){},
bb:function bb(){},
Q:function Q(){},
bC:function bC(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.$ti=d},
a6:function a6(a,b,c){var _=this
_.a=a
_.b=b
_.c=0
_.d=null
_.$ti=c},
a9:function a9(a,b,c){this.a=a
this.b=b
this.$ti=c},
ac:function ac(a,b,c){this.a=a
this.b=b
this.$ti=c},
bH:function bH(a,b,c){this.a=a
this.b=b
this.$ti=c},
X:function X(){},
eM(a,b,c){var t,s,r,q,p,o,n,m=A.t(a),l=A.bq(new A.P(a,m.h("P<1>")),!0,b),k=l.length,j=0
for(;;){if(!(j<k)){t=!0
break}s=l[j]
if(typeof s!="string"||"__proto__"===s){t=!1
break}++j}if(t){r={}
for(q=0,j=0;j<l.length;l.length===k||(0,A.i)(l),++j,q=p){s=l[j]
c.a(a.j(0,s))
p=q+1
r[s]=q}o=A.bq(new A.Y(a,m.h("Y<2>")),!0,c)
n=new A.b9(r,o,b.h("@<0>").B(c).h("b9<1,2>"))
n.$keys=l
return n}return new A.b7(A.hc(a,b,c),b.h("@<0>").B(c).h("b7<1,2>"))},
eN(){throw A.b(A.cx("Cannot modify constant Set"))},
fE(a){var t=A.fD(a)
if(t!=null)return t
return"minified:"+a},
iB(a,b){var t
if(b!=null){t=b.x
if(t!=null)return t}return u.da.b(a)},
j(a){var t
if(typeof a=="string")return a
if(typeof a=="number"){if(a!==0)return""+a}else if(!0===a)return"true"
else if(!1===a)return"false"
else if(a==null)return"null"
t=J.bW(a)
return t},
co(a){var t,s=$.eZ
if(s==null)s=$.eZ=Symbol("identityHashCode")
t=a[s]
if(t==null){t=Math.random()*0x3fffffff|0
a[s]=t}return t},
hg(a,b){var t,s=/^\s*[+-]?((0x[a-f0-9]+)|(\d+)|([a-z0-9]+))\s*$/i.exec(a)
if(s==null)return null
if(3>=s.length)return A.a(s,3)
t=s[3]
if(t!=null)return parseInt(a,10)
if(s[2]!=null)return parseInt(a,16)
return null},
cp(a){var t,s,r,q
if(a instanceof A.r)return A.J(A.E(a),null)
t=J.aJ(a)
if(t===B.V||t===B.X||u.cr.b(a)){s=B.u(a)
if(s!=="Object"&&s!=="")return s
r=a.constructor
if(typeof r=="function"){q=r.name
if(typeof q=="string"&&q!=="Object"&&q!=="")return q}}return A.J(A.E(a),null)},
f_(a){var t,s,r
if(a==null||typeof a=="number"||A.eu(a))return J.bW(a)
if(typeof a=="string")return JSON.stringify(a)
if(a instanceof A.H)return a.i(0)
if(a instanceof A.aD)return a.aP(!0)
t=$.fQ()
for(s=0;s<1;++s){r=t[s].c9(a)
if(r!=null)return r}return"Instance of '"+A.cp(a)+"'"},
he(){return Date.now()},
hf(){var t,s
if($.dl!==0)return
$.dl=1000
if(typeof window=="undefined")return
t=window
if(t==null)return
if(!!t.dartUseDateNowForTicks)return
s=t.performance
if(s==null)return
if(typeof s.now!="function")return
$.dl=1e6
$.dm=new A.dk(s)},
D(a){var t
if(a<=65535)return String.fromCharCode(a)
if(a<=1114111){t=a-65536
return String.fromCharCode((B.f.aO(t,10)|55296)>>>0,t&1023|56320)}throw A.b(A.aa(a,0,1114111,null,null))},
aK(a){throw A.b(A.fv(a))},
a(a,b){if(a==null)J.z(a)
throw A.b(A.cE(a,b))},
cE(a,b){var t,s="index"
if(!A.fq(b))return new A.a2(!0,b,s,null)
t=A.x(J.z(a))
if(b<0||b>=t)return A.ef(b,t,a,s)
return A.hh(b,s)},
iq(a,b,c){if(a>c)return A.aa(a,0,c,"start",null)
if(b!=null)if(b<a||b>c)return A.aa(b,a,c,"end",null)
return new A.a2(!0,b,"end",null)},
fv(a){return new A.a2(!0,a,null,null)},
b(a){return A.w(a,new Error())},
w(a,b){var t
if(a==null)a=new A.bD()
b.dartException=a
t=A.iL
if("defineProperty" in Object){Object.defineProperty(b,"message",{get:t})
b.name=""}else b.toString=t
return b},
iL(){return J.bW(this.dartException)},
W(a,b){throw A.w(a,b==null?new Error():b)},
n(a,b,c){var t
if(b==null)b=0
if(c==null)c=0
t=Error()
A.W(A.hO(a,b,c),t)},
hO(a,b,c){var t,s,r,q,p,o,n,m,l
if(typeof b=="string")t=b
else{s="[]=;add;removeWhere;retainWhere;removeRange;setRange;setInt8;setInt16;setInt32;setUint8;setUint16;setUint32;setFloat32;setFloat64".split(";")
r=s.length
q=b
if(q>r){c=q/r|0
q%=r}t=s[q]}p=typeof c=="string"?c:"modify;remove from;add to".split(";")[c]
o=u.j.b(a)?"list":"ByteData"
n=a.$flags|0
m="a "
if((n&4)!==0)l="constant "
else if((n&2)!==0){l="unmodifiable "
m="an "}else l=(n&1)!==0?"fixed-length ":""
return new A.bG("'"+t+"': Cannot "+p+" "+m+l+o)},
i(a){throw A.b(A.N(a))},
ab(a){var t,s,r,q,p,o
a=A.iH(a.replace(String({}),"$receiver$"))
t=a.match(/\\\$[a-zA-Z]+\\\$/g)
if(t==null)t=A.d([],u.s)
s=t.indexOf("\\$arguments\\$")
r=t.indexOf("\\$argumentsExpr\\$")
q=t.indexOf("\\$expr\\$")
p=t.indexOf("\\$method\\$")
o=t.indexOf("\\$receiver\\$")
return new A.ds(a.replace(new RegExp("\\\\\\$arguments\\\\\\$","g"),"((?:x|[^x])*)").replace(new RegExp("\\\\\\$argumentsExpr\\\\\\$","g"),"((?:x|[^x])*)").replace(new RegExp("\\\\\\$expr\\\\\\$","g"),"((?:x|[^x])*)").replace(new RegExp("\\\\\\$method\\\\\\$","g"),"((?:x|[^x])*)").replace(new RegExp("\\\\\\$receiver\\\\\\$","g"),"((?:x|[^x])*)"),s,r,q,p,o)},
dt(a){return function($expr$){var $argumentsExpr$="$arguments$"
try{$expr$.$method$($argumentsExpr$)}catch(t){return t.message}}(a)},
f2(a){return function($expr$){try{$expr$.$method$}catch(t){return t.message}}(a)},
ej(a,b){var t=b==null,s=t?null:b.method
return new A.cj(a,s,t?null:b.receiver)},
eD(a){if(a==null)return new A.dj(a)
if(typeof a!=="object")return a
if("dartException" in a)return A.aM(a,a.dartException)
return A.ij(a)},
aM(a,b){if(u.C.b(b))if(b.$thrownJsError==null)b.$thrownJsError=a
return b},
ij(a){var t,s,r,q,p,o,n,m,l,k,j,i,h
if(!("message" in a))return a
t=a.message
if("number" in a&&typeof a.number=="number"){s=a.number
r=s&65535
if((B.f.aO(s,16)&8191)===10)switch(r){case 438:return A.aM(a,A.ej(A.j(t)+" (Error "+r+")",null))
case 445:case 5007:A.j(t)
return A.aM(a,new A.bx())}}if(a instanceof TypeError){q=$.fG()
p=$.fH()
o=$.fI()
n=$.fJ()
m=$.fM()
l=$.fN()
k=$.fL()
$.fK()
j=$.fP()
i=$.fO()
h=q.K(t)
if(h!=null)return A.aM(a,A.ej(A.ar(t),h))
else{h=p.K(t)
if(h!=null){h.method="call"
return A.aM(a,A.ej(A.ar(t),h))}else if(o.K(t)!=null||n.K(t)!=null||m.K(t)!=null||l.K(t)!=null||k.K(t)!=null||n.K(t)!=null||j.K(t)!=null||i.K(t)!=null){A.ar(t)
return A.aM(a,new A.bx())}}return A.aM(a,new A.cw(typeof t=="string"?t:""))}if(a instanceof RangeError){if(typeof t=="string"&&t.indexOf("call stack")!==-1)return new A.bA()
t=function(b){try{return String(b)}catch(g){}return null}(a)
return A.aM(a,new A.a2(!1,null,null,typeof t=="string"?t.replace(/^RangeError:\s*/,""):t))}if(typeof InternalError=="function"&&a instanceof InternalError)if(typeof t=="string"&&t==="too much recursion")return new A.bA()
return a},
fA(a){if(a==null)return J.U(a)
if(typeof a=="object")return A.co(a)
return J.U(a)},
is(a,b){var t,s,r,q=a.length
for(t=0;t<q;t=r){s=t+1
r=s+1
b.l(0,a[t],a[s])}return b},
hW(a,b,c,d,e,f){u.Z.a(a)
switch(A.x(b)){case 0:return a.$0()
case 1:return a.$1(c)
case 2:return a.$2(c,d)
case 3:return a.$3(c,d,e)
case 4:return a.$4(c,d,e,f)}throw A.b(new A.dw("Unsupported number of arguments for wrapped closure"))},
il(a,b){var t=a.$identity
if(!!t)return t
t=A.im(a,b)
a.$identity=t
return t},
im(a,b){var t
switch(b){case 0:t=a.$0
break
case 1:t=a.$1
break
case 2:t=a.$2
break
case 3:t=a.$3
break
case 4:t=a.$4
break
default:t=null}if(t!=null)return t.bind(a)
return function(c,d,e){return function(f,g,h,i){return e(c,d,f,g,h,i)}}(a,b,A.hW)},
h4(a1){var t,s,r,q,p,o,n,m,l,k,j=a1.co,i=a1.iS,h=a1.iI,g=a1.nDA,f=a1.aI,e=a1.fs,d=a1.cs,c=e[0],b=d[0],a=j[c],a0=a1.fT
a0.toString
t=i?Object.create(new A.cs().constructor.prototype):Object.create(new A.aN(null,null).constructor.prototype)
t.$initialize=t.constructor
s=i?function static_tear_off(){this.$initialize()}:function tear_off(a2,a3){this.$initialize(a2,a3)}
t.constructor=s
s.prototype=t
t.$_name=c
t.$_target=a
r=!i
if(r)q=A.eL(c,a,h,g)
else{t.$static_name=c
q=a}t.$S=A.h0(a0,i,h)
t[b]=q
for(p=q,o=1;o<e.length;++o){n=e[o]
if(typeof n=="string"){m=j[n]
l=n
n=m}else l=""
k=d[o]
if(k!=null){if(r)n=A.eL(l,n,h,g)
t[k]=n}if(o===f)p=n}t.$C=p
t.$R=a1.rC
t.$D=a1.dV
return s},
h0(a,b,c){if(typeof a=="number")return a
if(typeof a=="string"){if(b)throw A.b("Cannot compute signature for static tearoff.")
return function(d,e){return function(){return e(this,d)}}(a,A.fZ)}throw A.b("Error in functionType of tearoff")},
h1(a,b,c,d){var t=A.eK
switch(b?-1:a){case 0:return function(e,f){return function(){return f(this)[e]()}}(c,t)
case 1:return function(e,f){return function(g){return f(this)[e](g)}}(c,t)
case 2:return function(e,f){return function(g,h){return f(this)[e](g,h)}}(c,t)
case 3:return function(e,f){return function(g,h,i){return f(this)[e](g,h,i)}}(c,t)
case 4:return function(e,f){return function(g,h,i,j){return f(this)[e](g,h,i,j)}}(c,t)
case 5:return function(e,f){return function(g,h,i,j,k){return f(this)[e](g,h,i,j,k)}}(c,t)
default:return function(e,f){return function(){return e.apply(f(this),arguments)}}(d,t)}},
eL(a,b,c,d){if(c)return A.h3(a,b,d)
return A.h1(b.length,d,a,b)},
h2(a,b,c,d){var t=A.eK,s=A.h_
switch(b?-1:a){case 0:throw A.b(new A.cq("Intercepted function with no arguments."))
case 1:return function(e,f,g){return function(){return f(this)[e](g(this))}}(c,s,t)
case 2:return function(e,f,g){return function(h){return f(this)[e](g(this),h)}}(c,s,t)
case 3:return function(e,f,g){return function(h,i){return f(this)[e](g(this),h,i)}}(c,s,t)
case 4:return function(e,f,g){return function(h,i,j){return f(this)[e](g(this),h,i,j)}}(c,s,t)
case 5:return function(e,f,g){return function(h,i,j,k){return f(this)[e](g(this),h,i,j,k)}}(c,s,t)
case 6:return function(e,f,g){return function(h,i,j,k,l){return f(this)[e](g(this),h,i,j,k,l)}}(c,s,t)
default:return function(e,f,g){return function(){var r=[g(this)]
Array.prototype.push.apply(r,arguments)
return e.apply(f(this),r)}}(d,s,t)}},
h3(a,b,c){var t,s
if($.eI==null)$.eI=A.eH("interceptor")
if($.eJ==null)$.eJ=A.eH("receiver")
t=b.length
s=A.h2(t,c,a,b)
return s},
ex(a){return A.h4(a)},
fZ(a,b){return A.bS(v.typeUniverse,A.E(a.a),b)},
eK(a){return a.a},
h_(a){return a.b},
eH(a){var t,s,r,q=new A.aN("receiver","interceptor"),p=Object.getOwnPropertyNames(q)
p.$flags=1
t=p
for(p=t.length,s=0;s<p;++s){r=t[s]
if(q[r]===a)return r}throw A.b(A.l("Field name "+a+" not found."))},
dX(a){return v.getIsolateTag(a)},
iC(a){var t,s,r,q,p,o=A.ar($.fx.$1(a)),n=$.dW[o]
if(n!=null){Object.defineProperty(a,v.dispatchPropertyName,{value:n,enumerable:false,writable:true,configurable:true})
return n.i}t=$.e1[o]
if(t!=null)return t
s=v.interceptorsByTag[o]
if(s==null){r=A.fl($.fu.$2(a,o))
if(r!=null){n=$.dW[r]
if(n!=null){Object.defineProperty(a,v.dispatchPropertyName,{value:n,enumerable:false,writable:true,configurable:true})
return n.i}t=$.e1[r]
if(t!=null)return t
s=v.interceptorsByTag[r]
o=r}}if(s==null)return null
t=s.prototype
q=o[0]
if(q==="!"){n=A.e3(t)
$.dW[o]=n
Object.defineProperty(a,v.dispatchPropertyName,{value:n,enumerable:false,writable:true,configurable:true})
return n.i}if(q==="~"){$.e1[o]=t
return t}if(q==="-"){p=A.e3(t)
Object.defineProperty(Object.getPrototypeOf(a),v.dispatchPropertyName,{value:p,enumerable:false,writable:true,configurable:true})
return p.i}if(q==="+")return A.fB(a,t)
if(q==="*")throw A.b(A.f3(o))
if(v.leafTags[o]===true){p=A.e3(t)
Object.defineProperty(Object.getPrototypeOf(a),v.dispatchPropertyName,{value:p,enumerable:false,writable:true,configurable:true})
return p.i}else return A.fB(a,t)},
fB(a,b){var t=Object.getPrototypeOf(a)
Object.defineProperty(t,v.dispatchPropertyName,{value:J.eB(b,t,null,null),enumerable:false,writable:true,configurable:true})
return b},
e3(a){return J.eB(a,!1,null,!!a.$iaR)},
iE(a,b,c){var t=b.prototype
if(v.leafTags[a]===true)return A.e3(t)
else return J.eB(t,c,null,null)},
ix(){if(!0===$.ez)return
$.ez=!0
A.iy()},
iy(){var t,s,r,q,p,o,n,m
$.dW=Object.create(null)
$.e1=Object.create(null)
A.iw()
t=v.interceptorsByTag
s=Object.getOwnPropertyNames(t)
if(typeof window!="undefined"){window
r=function(){}
for(q=0;q<s.length;++q){p=s[q]
o=$.fC.$1(p)
if(o!=null){n=A.iE(p,t[p],o)
if(n!=null){Object.defineProperty(o,v.dispatchPropertyName,{value:n,enumerable:false,writable:true,configurable:true})
r.prototype=o}}}}for(q=0;q<s.length;++q){p=s[q]
if(/^[A-Za-z_]/.test(p)){m=t[p]
t["!"+p]=m
t["~"+p]=m
t["-"+p]=m
t["+"+p]=m
t["*"+p]=m}}},
iw(){var t,s,r,q,p,o,n=B.D()
n=A.b1(B.E,A.b1(B.F,A.b1(B.v,A.b1(B.v,A.b1(B.G,A.b1(B.H,A.b1(B.I(B.u),n)))))))
if(typeof dartNativeDispatchHooksTransformer!="undefined"){t=dartNativeDispatchHooksTransformer
if(typeof t=="function")t=[t]
if(Array.isArray(t))for(s=0;s<t.length;++s){r=t[s]
if(typeof r=="function")n=r(n)||n}}q=n.getTag
p=n.getUnknownTag
o=n.prototypeForTag
$.fx=new A.dZ(q)
$.fu=new A.e_(p)
$.fC=new A.e0(o)},
b1(a,b){return a(b)||b},
ip(a,b){var t=b.length,s=v.rttc[""+t+";"+a]
if(s==null)return null
if(t===0)return s
if(t===s.length)return s.apply(null,b)
return s(b)},
iH(a){if(/[[\]{}()*+?.\\^$|]/.test(a))return a.replace(/[[\]{}()*+?.\\^$|]/g,"\\$&")
return a},
aE:function aE(a,b,c){this.a=a
this.b=b
this.c=c},
b7:function b7(a,b){this.a=a
this.$ti=b},
b6:function b6(){},
b9:function b9(a,b,c){this.a=a
this.b=b
this.$ti=c},
bI:function bI(a,b,c){var _=this
_.a=a
_.b=b
_.c=0
_.d=null
_.$ti=c},
b8:function b8(){},
ba:function ba(a,b,c){this.a=a
this.b=b
this.$ti=c},
ce:function ce(){},
aO:function aO(a,b){this.a=a
this.$ti=b},
dk:function dk(a){this.a=a},
bz:function bz(){},
ds:function ds(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
bx:function bx(){},
cj:function cj(a,b,c){this.a=a
this.b=b
this.c=c},
cw:function cw(a){this.a=a},
dj:function dj(a){this.a=a},
H:function H(){},
c_:function c_(){},
c0:function c0(){},
cu:function cu(){},
cs:function cs(){},
aN:function aN(a,b){this.a=a
this.b=b},
cq:function cq(a){this.a=a},
a5:function a5(a){var _=this
_.a=0
_.f=_.e=_.d=_.c=_.b=null
_.r=0
_.$ti=a},
dd:function dd(a,b){this.a=a
this.b=b
this.c=null},
P:function P(a,b){this.a=a
this.$ti=b},
bo:function bo(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=null
_.$ti=d},
Y:function Y(a,b){this.a=a
this.$ti=b},
bp:function bp(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=null
_.$ti=d},
dZ:function dZ(a){this.a=a},
e_:function e_(a){this.a=a},
e0:function e0(a){this.a=a},
aD:function aD(){},
aY:function aY(){},
G(a){return a},
hd(a){return new Float64Array(a)},
er(a,b,c){if(a>>>0!==a||a>=c)throw A.b(A.cE(b,a))},
hM(a,b,c){var t
if(!(a>>>0!==a))t=b>>>0!==b||a>b||b>c
else t=!0
if(t)throw A.b(A.iq(a,b,c))
return b},
aV:function aV(){},
bv:function bv(){},
a0:function a0(){},
bt:function bt(){},
bu:function bu(){},
br:function br(){},
bs:function bs(){},
bJ:function bJ(){},
bK:function bK(){},
bL:function bL(){},
bM:function bM(){},
em(a,b){var t=b.c
return t==null?b.c=A.bQ(a,"eP",[b.x]):t},
f0(a){var t=a.w
if(t===6||t===7)return A.f0(a.x)
return t===11||t===12},
hi(a){return a.as},
bV(a){return A.dM(v.typeUniverse,a,!1)},
iA(a,b){var t,s,r,q,p
if(a==null)return null
t=b.y
s=a.Q
if(s==null)s=a.Q=new Map()
r=b.as
q=s.get(r)
if(q!=null)return q
p=A.as(v.typeUniverse,a.x,t,0)
s.set(r,p)
return p},
as(a0,a1,a2,a3){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a=a1.w
switch(a){case 5:case 1:case 2:case 3:case 4:return a1
case 6:t=a1.x
s=A.as(a0,t,a2,a3)
if(s===t)return a1
return A.fc(a0,s,!0)
case 7:t=a1.x
s=A.as(a0,t,a2,a3)
if(s===t)return a1
return A.fb(a0,s,!0)
case 8:r=a1.y
q=A.b0(a0,r,a2,a3)
if(q===r)return a1
return A.bQ(a0,a1.x,q)
case 9:p=a1.x
o=A.as(a0,p,a2,a3)
n=a1.y
m=A.b0(a0,n,a2,a3)
if(o===p&&m===n)return a1
return A.ep(a0,o,m)
case 10:l=a1.x
k=a1.y
j=A.b0(a0,k,a2,a3)
if(j===k)return a1
return A.fd(a0,l,j)
case 11:i=a1.x
h=A.as(a0,i,a2,a3)
g=a1.y
f=A.ig(a0,g,a2,a3)
if(h===i&&f===g)return a1
return A.fa(a0,h,f)
case 12:e=a1.y
a3+=e.length
d=A.b0(a0,e,a2,a3)
p=a1.x
o=A.as(a0,p,a2,a3)
if(d===e&&o===p)return a1
return A.eq(a0,o,d,!0)
case 13:c=a1.x
if(c<a3)return a1
b=a2[c-a3]
if(b==null)return a1
return b
default:throw A.b(A.bZ("Attempted to substitute unexpected RTI kind "+a))}},
b0(a,b,c,d){var t,s,r,q,p=b.length,o=A.dN(p)
for(t=!1,s=0;s<p;++s){r=b[s]
q=A.as(a,r,c,d)
if(q!==r)t=!0
o[s]=q}return t?o:b},
ih(a,b,c,d){var t,s,r,q,p,o,n=b.length,m=A.dN(n)
for(t=!1,s=0;s<n;s+=3){r=b[s]
q=b[s+1]
p=b[s+2]
o=A.as(a,p,c,d)
if(o!==p)t=!0
m.splice(s,3,r,q,o)}return t?m:b},
ig(a,b,c,d){var t,s=b.a,r=A.b0(a,s,c,d),q=b.b,p=A.b0(a,q,c,d),o=b.c,n=A.ih(a,o,c,d)
if(r===s&&p===q&&n===o)return b
t=new A.cz()
t.a=r
t.b=p
t.c=n
return t},
d(a,b){a[v.arrayRti]=b
return a},
dV(a){var t=a.$S
if(t!=null){if(typeof t=="number")return A.iv(t)
return a.$S()}return null},
iz(a,b){var t
if(A.f0(b))if(a instanceof A.H){t=A.dV(a)
if(t!=null)return t}return A.E(a)},
E(a){if(a instanceof A.r)return A.t(a)
if(Array.isArray(a))return A.A(a)
return A.et(J.aJ(a))},
A(a){var t=a[v.arrayRti],s=u.b
if(t==null)return s
if(t.constructor!==s.constructor)return s
return t},
t(a){var t=a.$ti
return t!=null?t:A.et(a)},
et(a){var t=a.constructor,s=t.$ccache
if(s!=null)return s
return A.hV(a,t)},
hV(a,b){var t=a instanceof A.H?Object.getPrototypeOf(Object.getPrototypeOf(a)).constructor:b,s=A.hD(v.typeUniverse,t.name)
b.$ccache=s
return s},
iv(a){var t,s=v.types,r=s[a]
if(typeof r=="string"){t=A.dM(v.typeUniverse,r,!1)
s[a]=t
return t}return r},
iu(a){return A.ae(A.t(a))},
ey(a){var t=A.dV(a)
return A.ae(t==null?A.E(a):t)},
ew(a){var t
if(a instanceof A.aD)return A.ir(a.$r,a.aH())
t=a instanceof A.H?A.dV(a):null
if(t!=null)return t
if(u.R.b(a))return J.fV(a).a
if(Array.isArray(a))return A.A(a)
return A.E(a)},
ae(a){var t=a.r
return t==null?a.r=new A.dL(a):t},
ir(a,b){var t,s,r=b,q=r.length
if(q===0)return u.cD
if(0>=q)return A.a(r,0)
t=A.bS(v.typeUniverse,A.ew(r[0]),"@<0>")
for(s=1;s<q;++s){if(!(s<r.length))return A.a(r,s)
t=A.ff(v.typeUniverse,t,A.ew(r[s]))}return A.bS(v.typeUniverse,t,a)},
ea(a){return A.ae(A.dM(v.typeUniverse,a,!1))},
hU(a){var t=this
t.b=A.ie(t)
return t.b(a)},
ie(a){var t,s,r,q,p
if(a===u.K)return A.i1
if(A.aL(a))return A.i5
t=a.w
if(t===6)return A.hS
if(t===1)return A.fs
if(t===7)return A.hX
s=A.ic(a)
if(s!=null)return s
if(t===8){r=a.x
if(a.y.every(A.aL)){a.f="$i"+r
if(r==="f")return A.i_
if(a===u.m)return A.hZ
return A.i4}}else if(t===10){q=A.ip(a.x,a.y)
p=q==null?A.fs:q
return p==null?A.fk(p):p}return A.hQ},
ic(a){if(a.w===8){if(a===u.S)return A.fq
if(a===u.i||a===u.H)return A.i0
if(a===u.N)return A.i3
if(a===u.y)return A.eu}return null},
hT(a){var t=this,s=A.hP
if(A.aL(t))s=A.hK
else if(t===u.K)s=A.fk
else if(A.b2(t)){s=A.hR
if(t===u.a3)s=A.hH
else if(t===u.aD)s=A.fl
else if(t===u.cG)s=A.hF
else if(t===u.ae)s=A.fj
else if(t===u.I)s=A.hG
else if(t===u.aQ)s=A.hJ}else if(t===u.S)s=A.x
else if(t===u.N)s=A.ar
else if(t===u.y)s=A.fi
else if(t===u.H)s=A.aH
else if(t===u.i)s=A.ad
else if(t===u.m)s=A.hI
t.a=s
return t.a(a)},
hQ(a){var t=this
if(a==null)return A.b2(t)
return A.fy(v.typeUniverse,A.iz(a,t),t)},
hS(a){if(a==null)return!0
return this.x.b(a)},
i4(a){var t,s=this
if(a==null)return A.b2(s)
t=s.f
if(a instanceof A.r)return!!a[t]
return!!J.aJ(a)[t]},
i_(a){var t,s=this
if(a==null)return A.b2(s)
if(typeof a!="object")return!1
if(Array.isArray(a))return!0
t=s.f
if(a instanceof A.r)return!!a[t]
return!!J.aJ(a)[t]},
hZ(a){var t=this
if(a==null)return!1
if(typeof a=="object"){if(a instanceof A.r)return!!a[t.f]
return!0}if(typeof a=="function")return!0
return!1},
fr(a){if(typeof a=="object"){if(a instanceof A.r)return u.m.b(a)
return!0}if(typeof a=="function")return!0
return!1},
hP(a){var t=this
if(a==null){if(A.b2(t))return a}else if(t.b(a))return a
throw A.w(A.fm(a,t),new Error())},
hR(a){var t=this
if(a==null||t.b(a))return a
throw A.w(A.fm(a,t),new Error())},
fm(a,b){return new A.aZ("TypeError: "+A.f4(a,A.J(b,null)))},
ik(a,b,c,d){if(A.fy(v.typeUniverse,a,b))return a
throw A.w(A.hv("The type argument '"+A.J(a,null)+"' is not a subtype of the type variable bound '"+A.J(b,null)+"' of type variable '"+c+"' in '"+d+"'."),new Error())},
f4(a,b){return A.c6(a)+": type '"+A.J(A.ew(a),null)+"' is not a subtype of type '"+b+"'"},
hv(a){return new A.aZ("TypeError: "+a)},
V(a,b){return new A.aZ("TypeError: "+A.f4(a,b))},
hX(a){var t=this
return t.x.b(a)||A.em(v.typeUniverse,t).b(a)},
i1(a){return a!=null},
fk(a){if(a!=null)return a
throw A.w(A.V(a,"Object"),new Error())},
i5(a){return!0},
hK(a){return a},
fs(a){return!1},
eu(a){return!0===a||!1===a},
fi(a){if(!0===a)return!0
if(!1===a)return!1
throw A.w(A.V(a,"bool"),new Error())},
hF(a){if(!0===a)return!0
if(!1===a)return!1
if(a==null)return a
throw A.w(A.V(a,"bool?"),new Error())},
ad(a){if(typeof a=="number")return a
throw A.w(A.V(a,"double"),new Error())},
hG(a){if(typeof a=="number")return a
if(a==null)return a
throw A.w(A.V(a,"double?"),new Error())},
fq(a){return typeof a=="number"&&Math.floor(a)===a},
x(a){if(typeof a=="number"&&Math.floor(a)===a)return a
throw A.w(A.V(a,"int"),new Error())},
hH(a){if(typeof a=="number"&&Math.floor(a)===a)return a
if(a==null)return a
throw A.w(A.V(a,"int?"),new Error())},
i0(a){return typeof a=="number"},
aH(a){if(typeof a=="number")return a
throw A.w(A.V(a,"num"),new Error())},
fj(a){if(typeof a=="number")return a
if(a==null)return a
throw A.w(A.V(a,"num?"),new Error())},
i3(a){return typeof a=="string"},
ar(a){if(typeof a=="string")return a
throw A.w(A.V(a,"String"),new Error())},
fl(a){if(typeof a=="string")return a
if(a==null)return a
throw A.w(A.V(a,"String?"),new Error())},
hI(a){if(A.fr(a))return a
throw A.w(A.V(a,"JSObject"),new Error())},
hJ(a){if(a==null)return a
if(A.fr(a))return a
throw A.w(A.V(a,"JSObject?"),new Error())},
ft(a,b){var t,s,r
for(t="",s="",r=0;r<a.length;++r,s=", ")t+=s+A.J(a[r],b)
return t},
ia(a,b){var t,s,r,q,p,o,n=a.x,m=a.y
if(""===n)return"("+A.ft(m,b)+")"
t=m.length
s=n.split(",")
r=s.length-t
for(q="(",p="",o=0;o<t;++o,p=", "){q+=p
if(r===0)q+="{"
q+=A.J(m[o],b)
if(r>=0)q+=" "+s[r];++r}return q+"})"},
fo(a2,a3,a4){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0=", ",a1=null
if(a4!=null){t=a4.length
if(a3==null)a3=A.d([],u.s)
else a1=a3.length
s=a3.length
for(r=t;r>0;--r)B.a.k(a3,"T"+(s+r))
for(q=u.X,p="<",o="",r=0;r<t;++r,o=a0){n=a3.length
m=n-1-r
if(!(m>=0))return A.a(a3,m)
p=p+o+a3[m]
l=a4[r]
k=l.w
if(!(k===2||k===3||k===4||k===5||l===q))p+=" extends "+A.J(l,a3)}p+=">"}else p=""
q=a2.x
j=a2.y
i=j.a
h=i.length
g=j.b
f=g.length
e=j.c
d=e.length
c=A.J(q,a3)
for(b="",a="",r=0;r<h;++r,a=a0)b+=a+A.J(i[r],a3)
if(f>0){b+=a+"["
for(a="",r=0;r<f;++r,a=a0)b+=a+A.J(g[r],a3)
b+="]"}if(d>0){b+=a+"{"
for(a="",r=0;r<d;r+=3,a=a0){b+=a
if(e[r+1])b+="required "
b+=A.J(e[r+2],a3)+" "+e[r]}b+="}"}if(a1!=null){a3.toString
a3.length=a1}return p+"("+b+") => "+c},
J(a,b){var t,s,r,q,p,o,n,m=a.w
if(m===5)return"erased"
if(m===2)return"dynamic"
if(m===3)return"void"
if(m===1)return"Never"
if(m===4)return"any"
if(m===6){t=a.x
s=A.J(t,b)
r=t.w
return(r===11||r===12?"("+s+")":s)+"?"}if(m===7)return"FutureOr<"+A.J(a.x,b)+">"
if(m===8){q=A.ii(a.x)
p=a.y
return p.length>0?q+("<"+A.ft(p,b)+">"):q}if(m===10)return A.ia(a,b)
if(m===11)return A.fo(a,b,null)
if(m===12)return A.fo(a.x,b,a.y)
if(m===13){o=a.x
n=b.length
o=n-1-o
if(!(o>=0&&o<n))return A.a(b,o)
return b[o]}return"?"},
ii(a){var t=A.fD(a)
if(t!=null)return t
return"minified:"+a},
hE(a,b){var t=a.tR[b]
while(typeof t=="string")t=a.tR[t]
return t},
hD(a,b){var t,s,r,q,p,o=a.eT,n=o[b]
if(n==null)return A.dM(a,b,!1)
else if(typeof n=="number"){t=n
s=A.bR(a,5,"#")
r=A.dN(t)
for(q=0;q<t;++q)r[q]=s
p=A.bQ(a,b,r)
o[b]=p
return p}else return n},
hC(a,b){return A.fg(a.tR,b)},
hB(a,b){return A.fg(a.eT,b)},
dM(a,b,c){var t,s=a.eC,r=s.get(b)
if(r!=null)return r
t=A.fe(a,null,b,!1)
s.set(b,t)
return t},
bS(a,b,c){var t,s,r=b.z
if(r==null)r=b.z=new Map()
t=r.get(c)
if(t!=null)return t
s=A.fe(a,b,c,!0)
r.set(c,s)
return s},
ff(a,b,c){var t,s,r,q=b.Q
if(q==null)q=b.Q=new Map()
t=c.as
s=q.get(t)
if(s!=null)return s
r=A.ep(a,b,c.w===9?c.y:[c])
q.set(t,r)
return r},
fe(a,b,c,d){return A.ht(A.hn(a,b,c,d))},
aq(a,b){b.a=A.hT
b.b=A.hU
return b},
bR(a,b,c){var t,s,r=a.eC.get(c)
if(r!=null)return r
t=new A.Z(null,null)
t.w=b
t.as=c
s=A.aq(a,t)
a.eC.set(c,s)
return s},
fc(a,b,c){var t,s=b.as+"?",r=a.eC.get(s)
if(r!=null)return r
t=A.hz(a,b,s,c)
a.eC.set(s,t)
return t},
hz(a,b,c,d){var t,s,r
if(d){t=b.w
s=!0
if(!A.aL(b))if(!(b===u.P||b===u.T))if(t!==6)s=t===7&&A.b2(b.x)
if(s)return b
else if(t===1)return u.P}r=new A.Z(null,null)
r.w=6
r.x=b
r.as=c
return A.aq(a,r)},
fb(a,b,c){var t,s=b.as+"/",r=a.eC.get(s)
if(r!=null)return r
t=A.hx(a,b,s,c)
a.eC.set(s,t)
return t},
hx(a,b,c,d){var t,s
if(d){t=b.w
if(A.aL(b)||b===u.K)return b
else if(t===1)return A.bQ(a,"eP",[b])
else if(b===u.P||b===u.T)return u.bc}s=new A.Z(null,null)
s.w=7
s.x=b
s.as=c
return A.aq(a,s)},
hA(a,b){var t,s,r=""+b+"^",q=a.eC.get(r)
if(q!=null)return q
t=new A.Z(null,null)
t.w=13
t.x=b
t.as=r
s=A.aq(a,t)
a.eC.set(r,s)
return s},
bP(a){var t,s,r,q=a.length
for(t="",s="",r=0;r<q;++r,s=",")t+=s+a[r].as
return t},
hw(a){var t,s,r,q,p,o=a.length
for(t="",s="",r=0;r<o;r+=3,s=","){q=a[r]
p=a[r+1]?"!":":"
t+=s+q+p+a[r+2].as}return t},
bQ(a,b,c){var t,s,r,q=b
if(c.length>0)q+="<"+A.bP(c)+">"
t=a.eC.get(q)
if(t!=null)return t
s=new A.Z(null,null)
s.w=8
s.x=b
s.y=c
if(c.length>0)s.c=c[0]
s.as=q
r=A.aq(a,s)
a.eC.set(q,r)
return r},
ep(a,b,c){var t,s,r,q,p,o
if(b.w===9){t=b.x
s=b.y.concat(c)}else{s=c
t=b}r=t.as+(";<"+A.bP(s)+">")
q=a.eC.get(r)
if(q!=null)return q
p=new A.Z(null,null)
p.w=9
p.x=t
p.y=s
p.as=r
o=A.aq(a,p)
a.eC.set(r,o)
return o},
fd(a,b,c){var t,s,r="+"+(b+"("+A.bP(c)+")"),q=a.eC.get(r)
if(q!=null)return q
t=new A.Z(null,null)
t.w=10
t.x=b
t.y=c
t.as=r
s=A.aq(a,t)
a.eC.set(r,s)
return s},
fa(a,b,c){var t,s,r,q,p,o=b.as,n=c.a,m=n.length,l=c.b,k=l.length,j=c.c,i=j.length,h="("+A.bP(n)
if(k>0){t=m>0?",":""
h+=t+"["+A.bP(l)+"]"}if(i>0){t=m>0?",":""
h+=t+"{"+A.hw(j)+"}"}s=o+(h+")")
r=a.eC.get(s)
if(r!=null)return r
q=new A.Z(null,null)
q.w=11
q.x=b
q.y=c
q.as=s
p=A.aq(a,q)
a.eC.set(s,p)
return p},
eq(a,b,c,d){var t,s=b.as+("<"+A.bP(c)+">"),r=a.eC.get(s)
if(r!=null)return r
t=A.hy(a,b,c,s,d)
a.eC.set(s,t)
return t},
hy(a,b,c,d,e){var t,s,r,q,p,o,n,m
if(e){t=c.length
s=A.dN(t)
for(r=0,q=0;q<t;++q){p=c[q]
if(p.w===1){s[q]=p;++r}}if(r>0){o=A.as(a,b,s,0)
n=A.b0(a,c,s,0)
return A.eq(a,o,n,c!==n)}}m=new A.Z(null,null)
m.w=12
m.x=b
m.y=c
m.as=d
return A.aq(a,m)},
hn(a,b,c,d){return{u:a,e:b,r:c,s:[],p:0,n:d}},
ht(a){var t,s,r,q,p,o,n,m=a.r,l=a.s
for(t=m.length,s=0;s<t;){r=m.charCodeAt(s)
if(r>=48&&r<=57)s=A.hp(s+1,r,m,l)
else if((((r|32)>>>0)-97&65535)<26||r===95||r===36||r===124)s=A.f7(a,s,m,l,!1)
else if(r===46)s=A.f7(a,s,m,l,!0)
else{++s
switch(r){case 44:break
case 58:l.push(!1)
break
case 33:l.push(!0)
break
case 59:l.push(A.aC(a.u,a.e,l.pop()))
break
case 94:l.push(A.hA(a.u,l.pop()))
break
case 35:l.push(A.bR(a.u,5,"#"))
break
case 64:l.push(A.bR(a.u,2,"@"))
break
case 126:l.push(A.bR(a.u,3,"~"))
break
case 60:l.push(a.p)
a.p=l.length
break
case 62:A.hr(a,l)
break
case 38:A.hq(a,l)
break
case 63:q=a.u
l.push(A.fc(q,A.aC(q,a.e,l.pop()),a.n))
break
case 47:q=a.u
l.push(A.fb(q,A.aC(q,a.e,l.pop()),a.n))
break
case 40:l.push(-3)
l.push(a.p)
a.p=l.length
break
case 41:A.ho(a,l)
break
case 91:l.push(a.p)
a.p=l.length
break
case 93:p=l.splice(a.p)
A.f8(a.u,a.e,p)
a.p=l.pop()
l.push(p)
l.push(-1)
break
case 123:l.push(a.p)
a.p=l.length
break
case 125:p=l.splice(a.p)
A.hu(a.u,a.e,p)
a.p=l.pop()
l.push(p)
l.push(-2)
break
case 43:o=m.indexOf("(",s)
l.push(m.substring(s,o))
l.push(-4)
l.push(a.p)
a.p=l.length
s=o+1
break
default:throw"Bad character "+r}}}n=l.pop()
return A.aC(a.u,a.e,n)},
hp(a,b,c,d){var t,s,r=b-48
for(t=c.length;a<t;++a){s=c.charCodeAt(a)
if(!(s>=48&&s<=57))break
r=r*10+(s-48)}d.push(r)
return a},
f7(a,b,c,d,e){var t,s,r,q,p,o,n=b+1
for(t=c.length;n<t;++n){s=c.charCodeAt(n)
if(s===46){if(e)break
e=!0}else{if(!((((s|32)>>>0)-97&65535)<26||s===95||s===36||s===124))r=s>=48&&s<=57
else r=!0
if(!r)break}}q=c.substring(b,n)
if(e){t=a.u
p=a.e
if(p.w===9)p=p.x
o=A.hE(t,p.x)[q]
if(o==null)A.W('No "'+q+'" in "'+A.hi(p)+'"')
d.push(A.bS(t,p,o))}else d.push(q)
return n},
hr(a,b){var t,s=a.u,r=A.f6(a,b),q=b.pop()
if(typeof q=="string")b.push(A.bQ(s,q,r))
else{t=A.aC(s,a.e,q)
switch(t.w){case 11:b.push(A.eq(s,t,r,a.n))
break
default:b.push(A.ep(s,t,r))
break}}},
ho(a,b){var t,s,r,q=a.u,p=b.pop(),o=null,n=null
if(typeof p=="number")switch(p){case-1:o=b.pop()
break
case-2:n=b.pop()
break
default:b.push(p)
break}else b.push(p)
t=A.f6(a,b)
p=b.pop()
switch(p){case-3:p=b.pop()
if(o==null)o=q.sEA
if(n==null)n=q.sEA
s=A.aC(q,a.e,p)
r=new A.cz()
r.a=t
r.b=o
r.c=n
b.push(A.fa(q,s,r))
return
case-4:b.push(A.fd(q,b.pop(),t))
return
default:throw A.b(A.bZ("Unexpected state under `()`: "+A.j(p)))}},
hq(a,b){var t=b.pop()
if(0===t){b.push(A.bR(a.u,1,"0&"))
return}if(1===t){b.push(A.bR(a.u,4,"1&"))
return}throw A.b(A.bZ("Unexpected extended operation "+A.j(t)))},
f6(a,b){var t=b.splice(a.p)
A.f8(a.u,a.e,t)
a.p=b.pop()
return t},
aC(a,b,c){if(typeof c=="string")return A.bQ(a,c,a.sEA)
else if(typeof c=="number"){b.toString
return A.hs(a,b,c)}else return c},
f8(a,b,c){var t,s=c.length
for(t=0;t<s;++t)c[t]=A.aC(a,b,c[t])},
hu(a,b,c){var t,s=c.length
for(t=2;t<s;t+=3)c[t]=A.aC(a,b,c[t])},
hs(a,b,c){var t,s,r=b.w
if(r===9){if(c===0)return b.x
t=b.y
s=t.length
if(c<=s)return t[c-1]
c-=s
b=b.x
r=b.w}else if(c===0)return b
if(r!==8)throw A.b(A.bZ("Indexed base must be an interface type"))
t=b.y
if(c<=t.length)return t[c-1]
throw A.b(A.bZ("Bad index "+c+" for "+b.i(0)))},
fy(a,b,c){var t,s=b.d
if(s==null)s=b.d=new Map()
t=s.get(c)
if(t==null){t=A.y(a,b,null,c,null)
s.set(c,t)}return t},
y(a,b,c,d,e){var t,s,r,q,p,o,n,m,l,k,j
if(b===d)return!0
if(A.aL(d))return!0
t=b.w
if(t===4)return!0
if(A.aL(b))return!1
if(b.w===1)return!0
s=t===13
if(s)if(A.y(a,c[b.x],c,d,e))return!0
r=d.w
q=u.P
if(b===q||b===u.T){if(r===7)return A.y(a,b,c,d.x,e)
return d===q||d===u.T||r===6}if(d===u.K){if(t===7)return A.y(a,b.x,c,d,e)
return t!==6}if(t===7){if(!A.y(a,b.x,c,d,e))return!1
return A.y(a,A.em(a,b),c,d,e)}if(t===6)return A.y(a,q,c,d,e)&&A.y(a,b.x,c,d,e)
if(r===7){if(A.y(a,b,c,d.x,e))return!0
return A.y(a,b,c,A.em(a,d),e)}if(r===6)return A.y(a,b,c,q,e)||A.y(a,b,c,d.x,e)
if(s)return!1
q=t!==11
if((!q||t===12)&&d===u.Z)return!0
p=t===10
if(p&&d===u.cY)return!0
if(r===12){if(b===u.L)return!0
if(t!==12)return!1
o=b.y
n=d.y
m=o.length
if(m!==n.length)return!1
c=c==null?o:o.concat(c)
e=e==null?n:n.concat(e)
for(l=0;l<m;++l){k=o[l]
j=n[l]
if(!A.y(a,k,c,j,e)||!A.y(a,j,e,k,c))return!1}return A.fp(a,b.x,c,d.x,e)}if(r===11){if(b===u.L)return!0
if(q)return!1
return A.fp(a,b,c,d,e)}if(t===8){if(r!==8)return!1
return A.hY(a,b,c,d,e)}if(p&&r===10)return A.i2(a,b,c,d,e)
return!1},
fp(a2,a3,a4,a5,a6){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1
if(!A.y(a2,a3.x,a4,a5.x,a6))return!1
t=a3.y
s=a5.y
r=t.a
q=s.a
p=r.length
o=q.length
if(p>o)return!1
n=o-p
m=t.b
l=s.b
k=m.length
j=l.length
if(p+k<o+j)return!1
for(i=0;i<p;++i){h=r[i]
if(!A.y(a2,q[i],a6,h,a4))return!1}for(i=0;i<n;++i){h=m[i]
if(!A.y(a2,q[p+i],a6,h,a4))return!1}for(i=0;i<j;++i){h=m[n+i]
if(!A.y(a2,l[i],a6,h,a4))return!1}g=t.c
f=s.c
e=g.length
d=f.length
for(c=0,b=0;b<d;b+=3){a=f[b]
for(;;){if(c>=e)return!1
a0=g[c]
c+=3
if(a<a0)return!1
a1=g[c-2]
if(a0<a){if(a1)return!1
continue}h=f[b+1]
if(a1&&!h)return!1
h=g[c-1]
if(!A.y(a2,f[b+2],a6,h,a4))return!1
break}}while(c<e){if(g[c+1])return!1
c+=3}return!0},
hY(a,b,c,d,e){var t,s,r,q,p,o=b.x,n=d.x
while(o!==n){t=a.tR[o]
if(t==null)return!1
if(typeof t=="string"){o=t
continue}s=t[n]
if(s==null)return!1
r=s.length
q=r>0?new Array(r):v.typeUniverse.sEA
for(p=0;p<r;++p)q[p]=A.bS(a,b,s[p])
return A.fh(a,q,null,c,d.y,e)}return A.fh(a,b.y,null,c,d.y,e)},
fh(a,b,c,d,e,f){var t,s=b.length
for(t=0;t<s;++t)if(!A.y(a,b[t],d,e[t],f))return!1
return!0},
i2(a,b,c,d,e){var t,s=b.y,r=d.y,q=s.length
if(q!==r.length)return!1
if(b.x!==d.x)return!1
for(t=0;t<q;++t)if(!A.y(a,s[t],c,r[t],e))return!1
return!0},
b2(a){var t=a.w,s=!0
if(!(a===u.P||a===u.T))if(!A.aL(a))if(t!==6)s=t===7&&A.b2(a.x)
return s},
aL(a){var t=a.w
return t===2||t===3||t===4||t===5||a===u.X},
fg(a,b){var t,s,r=Object.keys(b),q=r.length
for(t=0;t<q;++t){s=r[t]
a[s]=b[s]}},
dN(a){return a>0?new Array(a):v.typeUniverse.sEA},
Z:function Z(a,b){var _=this
_.a=a
_.b=b
_.r=_.f=_.d=_.c=null
_.w=0
_.as=_.Q=_.z=_.y=_.x=null},
cz:function cz(){this.c=this.b=this.a=null},
dL:function dL(a){this.a=a},
cy:function cy(){},
aZ:function aZ(a){this.a=a},
f9(a,b,c){return 0},
aG:function aG(a,b){var _=this
_.a=a
_.e=_.d=_.c=_.b=null
_.$ti=b},
ap:function ap(a,b){this.a=a
this.$ti=b},
hb(a,b){return new A.a5(a.h("@<0>").B(b).h("a5<1,2>"))},
cl(a,b,c){return b.h("@<0>").B(c).h("eV<1,2>").a(A.is(a,new A.a5(b.h("@<0>").B(c).h("a5<1,2>"))))},
F(a,b){return new A.a5(a.h("@<0>").B(b).h("a5<1,2>"))},
eW(a){return new A.aA(a.h("aA<0>"))},
df(a){return new A.aA(a.h("aA<0>"))},
eo(){var t=Object.create(null)
t["<non-identifier-key>"]=t
delete t["<non-identifier-key>"]
return t},
f5(a,b,c){var t=new A.aB(a,b,c.h("aB<0>"))
t.c=a.e
return t},
hc(a,b,c){var t=A.hb(b,c)
a.J(0,new A.de(t,b,c))
return t},
dg(a,b){var t,s=A.eW(b)
for(t=J.b5(a);t.n();)s.k(0,b.a(t.gp()))
return s},
dh(a){var t,s
if(A.eA(a))return"{...}"
t=new A.aW("")
try{s={}
B.a.k($.T,a)
t.a+="{"
s.a=!0
a.J(0,new A.di(s,t))
t.a+="}"}finally{if(0>=$.T.length)return A.a($.T,-1)
$.T.pop()}s=t.a
return s.charCodeAt(0)==0?s:s},
aA:function aA(a){var _=this
_.a=0
_.f=_.e=_.d=_.c=_.b=null
_.r=0
_.$ti=a},
cC:function cC(a){this.a=a
this.c=this.b=null},
aB:function aB(a,b,c){var _=this
_.a=a
_.b=b
_.d=_.c=null
_.$ti=c},
de:function de(a,b,c){this.a=a
this.b=b
this.c=c},
u:function u(){},
S:function S(){},
di:function di(a,b){this.a=a
this.b=b},
bT:function bT(){},
aU:function aU(){},
bF:function bF(){},
al:function al(){},
bO:function bO(){},
b_:function b_(){},
i9(a,b){var t,s,r,q=null
try{q=JSON.parse(a)}catch(s){t=A.eD(s)
r=String(t)
throw A.b(new A.c8(r))}r=A.dP(q)
return r},
dP(a){var t
if(a==null)return null
if(typeof a!="object")return a
if(!Array.isArray(a))return new A.cA(a,Object.create(null))
for(t=0;t<a.length;++t)a[t]=A.dP(a[t])
return a},
eT(a,b,c){return new A.bn(a,b)},
hN(a){return a.ce()},
hl(a,b){return new A.dy(a,[],A.io())},
hm(a,b,c){var t,s=new A.aW(""),r=A.hl(s,b)
r.a5(a)
t=s.a
return t.charCodeAt(0)==0?t:t},
cA:function cA(a,b){this.a=a
this.b=b
this.c=null},
cB:function cB(a){this.a=a},
c1:function c1(){},
c3:function c3(){},
bn:function bn(a,b){this.a=a
this.b=b},
ck:function ck(a,b){this.a=a
this.b=b},
da:function da(){},
dc:function dc(a){this.b=a},
db:function db(a){this.a=a},
dz:function dz(){},
dA:function dA(a,b){this.a=a
this.b=b},
dy:function dy(a,b,c){this.c=a
this.a=b
this.b=c},
a7(a,b,c,d){var t,s=c?J.eS(a,d):J.eR(a,d)
if(a!==0&&b!=null)for(t=0;t<s.length;++t)s[t]=b
return s},
bq(a,b,c){var t,s=A.d([],c.h("k<0>"))
for(t=J.b5(a);t.n();)B.a.k(s,c.a(t.gp()))
if(b)return s
s.$flags=1
return s},
ek(a,b){var t,s=A.d([],b.h("k<0>"))
for(t=a.gq(a);t.n();)B.a.k(s,t.gp())
return s},
B(a,b){var t=A.bq(a,!1,b)
t.$flags=3
return t},
f1(a,b,c){var t=J.b5(b)
if(!t.n())return a
if(c.length===0){do a+=A.j(t.gp())
while(t.n())}else{a+=A.j(t.gp())
while(t.n())a=a+c+A.j(t.gp())}return a},
h6(a){return new A.c5(a)},
c6(a){if(typeof a=="number"||A.eu(a)||a==null)return J.bW(a)
if(typeof a=="string")return JSON.stringify(a)
return A.f_(a)},
bZ(a){return new A.bY(a)},
l(a){return new A.a2(!1,null,null,a)},
hh(a,b){return new A.by(null,null,!0,a,b,"Value not in range")},
aa(a,b,c,d,e){return new A.by(b,c,!0,a,d,"Invalid value")},
el(a,b,c){if(0>a||a>c)throw A.b(A.aa(a,0,c,"start",null))
if(b!=null){if(a>b||b>c)throw A.b(A.aa(b,a,c,"end",null))
return b}return c},
dn(a,b){if(a<0)throw A.b(A.aa(a,0,null,b,null))
return a},
ef(a,b,c,d){return new A.bh(b,!0,a,d,"Index out of range")},
cx(a){return new A.bG(a)},
f3(a){return new A.cv(a)},
am(a){return new A.bB(a)},
N(a){return new A.c2(a)},
h7(a,b,c){var t,s
if(A.eA(a)){if(b==="("&&c===")")return"(...)"
return b+"..."+c}t=A.d([],u.s)
B.a.k($.T,a)
try{A.i6(a,t)}finally{if(0>=$.T.length)return A.a($.T,-1)
$.T.pop()}s=A.f1(b,u.U.a(t),", ")+c
return s.charCodeAt(0)==0?s:s},
eh(a,b,c){var t,s
if(A.eA(a))return b+"..."+c
t=new A.aW(b)
B.a.k($.T,a)
try{s=t
s.a=A.f1(s.a,a,", ")}finally{if(0>=$.T.length)return A.a($.T,-1)
$.T.pop()}t.a+=c
s=t.a
return s.charCodeAt(0)==0?s:s},
i6(a,b){var t,s,r,q,p,o,n,m=a.gq(a),l=0,k=0
for(;;){if(!(l<80||k<3))break
if(!m.n())return
t=A.j(m.gp())
B.a.k(b,t)
l+=t.length+2;++k}if(!m.n()){if(k<=5)return
if(0>=b.length)return A.a(b,-1)
s=b.pop()
if(0>=b.length)return A.a(b,-1)
r=b.pop()}else{q=m.gp();++k
if(!m.n()){if(k<=4){B.a.k(b,A.j(q))
return}s=A.j(q)
if(0>=b.length)return A.a(b,-1)
r=b.pop()
l+=s.length+2}else{p=m.gp();++k
for(;m.n();q=p,p=o){o=m.gp();++k
if(k>100){for(;;){if(!(l>75&&k>3))break
if(0>=b.length)return A.a(b,-1)
l-=b.pop().length+2;--k}B.a.k(b,"...")
return}}r=A.j(q)
s=A.j(p)
l+=s.length+r.length+4}}if(k>b.length+2){l+=5
n="..."}else n=null
for(;;){if(!(l>80&&b.length>3))break
if(0>=b.length)return A.a(b,-1)
l-=b.pop().length+2
if(n==null){l+=5
n="..."}}if(n!=null)B.a.k(b,n)
B.a.k(b,r)
B.a.k(b,s)},
eX(a,b,c,d){var t
if(B.o===c){t=J.U(a)
b=J.U(b)
return A.en(A.an(A.an($.eb(),t),b))}if(B.o===d){t=J.U(a)
b=J.U(b)
c=J.U(c)
return A.en(A.an(A.an(A.an($.eb(),t),b),c))}t=J.U(a)
b=J.U(b)
c=J.U(c)
d=J.U(d)
d=A.en(A.an(A.an(A.an(A.an($.eb(),t),b),c),d))
return d},
c5:function c5(a){this.a=a},
dv:function dv(){},
q:function q(){},
bY:function bY(a){this.a=a},
bD:function bD(){},
a2:function a2(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
by:function by(a,b,c,d,e,f){var _=this
_.e=a
_.f=b
_.a=c
_.b=d
_.c=e
_.d=f},
bh:function bh(a,b,c,d,e){var _=this
_.f=a
_.a=b
_.b=c
_.c=d
_.d=e},
bG:function bG(a){this.a=a},
cv:function cv(a){this.a=a},
bB:function bB(a){this.a=a},
c2:function c2(a){this.a=a},
cm:function cm(){},
bA:function bA(){},
dw:function dw(a){this.a=a},
c8:function c8(a){this.a=a},
e:function e(){},
a8:function a8(a,b,c){this.a=a
this.b=b
this.$ti=c},
bw:function bw(){},
r:function r(){},
dr:function dr(){this.b=this.a=0},
aW:function aW(a){this.a=a},
ed(a){var t,s,r,q,p,o,n,m,l,k,j,i,h=A.eO(a),g=h.a,f=h.b,e=h.c
if(g===0){if(e===0)t=$.ag()
else t=new Float64Array(e)
return new A.v(0,t)}if(e===0)s=$.ag()
else s=new Float64Array(e)
for(t=a.length,r=s.length,q=s.$flags|0,p=0;p<t;++p){o=a[p]
n=o.a/g/f
for(m=o.b,l=m.length,k=0;k<e;++k){if(!(k<r))return A.a(s,k)
j=s[k]
if(!(k<l))return A.a(m,k)
i=m[k]
q&2&&A.n(s)
s[k]=j+n*i}}return new A.v(g*f,s)},
cP(a){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f=A.eO(a),e=f.a,d=f.b,c=f.c
if(e===0)throw A.b(A.am("A zero vector has no direction."))
t=u.n
s=A.d([],t)
for(r=a.length,q=0;p=a.length,q<p;a.length===r||(0,A.i)(a),++q)s.push(a[q].a/e/d)
r=c===0
if(r)o=$.ag()
else o=new Float64Array(c)
for(n=o.length,m=s.length,l=o.$flags|0,k=0;k<p;++k)for(j=0;j<c;++j){if(!(j<n))return A.a(o,j)
i=o[j]
if(!(k<m))return A.a(s,k)
h=s[k]
g=a[k].b
if(!(j<g.length))return A.a(g,j)
g=g[j]
l&2&&A.n(o)
o[j]=i+h*g}p=A.d([],u.W)
for(k=0;k<a.length;++k){if(!(k<s.length))return A.a(s,k)
m=s[k]
if(r)l=$.ag()
else{l=A.d([],t)
for(j=0;j<c;++j){if(!(k<a.length))return A.a(a,k)
i=a[k].b
if(!(j<i.length))return A.a(i,j)
i=i[j]
if(!(k<s.length))return A.a(s,k)
h=s[k]
if(!(j<n))return A.a(o,j)
l.push((i-h*o[j])/d/e)}l=new Float64Array(A.G(l))}p.push(new A.v(m,l))}return p},
eO(a){var t,s,r,q,p,o,n,m
if(a.length===0)return B.a1
t=B.a.gaR(a).b.length
for(s=a.length,r=0,q=0;q<s;++q){p=a[q]
if(p.b.length!==t)throw A.b(A.l("Dual components need one local dimension."))
o=p.a
if(!isFinite(o))throw A.b(A.am("A geometric vector must have finite coordinates."))
r=Math.max(r,Math.abs(o))}if(r===0)return new A.aE(0,0,t)
for(n=0,q=0;q<s;++q){m=a[q].a/r
n+=m*m}return new A.aE(r,Math.sqrt(n),t)},
v:function v(a,b){this.a=a
this.b=b},
M(a){var t,s,r,q,p,o
for(t=a.length,s=0,r=1,q=0;q<t;++q){p=Math.abs(a[q])
if(!isFinite(p))return p
if(p===0)continue
if(s<p){o=s/p
r=1+r*o*o
s=p}else{o=p/s
r+=o*o}}return s===0?0:s*Math.sqrt(r)},
a1(a,b){var t,s,r,q,p
for(t=a.length,s=b.length,r=0,q=0;q<t;++q){p=a[q]
if(!(q<s))return A.a(b,q)
r+=p*b[q]}return r},
ev(a,b,c,d,e){var t,s,r,q,p,o,n,m=a.a,l=new Float64Array(m),k=a.b,j=new Float64Array(k),i=new Float64Array(k)
a.U(e,l)
for(t=b.length,s=0;s<m;++s){r=l[s]
if(!(s<t))return A.a(b,s)
q=b[s]
if(!(s<m))return A.a(l,s)
l[s]=r+q}a.P(l,j)
a.P(b,i)
for(m=c.length,t=e.length,p=0;p<k;++p){r=j[p]
if(!(p<m))return A.a(c,p)
q=c[p]
if(!(p<t))return A.a(e,p)
o=e[p]
if(!(p<k))return A.a(j,p)
j[p]=r+d*q*o}n=A.M(i)
return n===0?A.M(j):A.M(j)/n},
iG(b9,c0,c1,c2,c3,c4,c5){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6=b9.a,b7=b9.b,b8=c0.length
if(b8!==b7||c4<=0||!isFinite(c4))throw A.b(A.l("Invalid nullspace projection arguments."))
if(b6===0||b7===0)return new A.ax(B.d,new Float64Array(A.G(c0)))
t=b9.e
s=A.M(t)*A.M(c0)
if(!isFinite(s))return new A.ax(B.e,new Float64Array(b7))
r=new A.e4(b6,b9,s,c4)
q=c5.$0()
if(q==null?!1:q)return r.$3(new Float64Array(A.G(c0)),0,B.k)
if(b7<=c1&&b6*b7<=c2){b8=b7*b6
p=new Float64Array(b8)
for(q=b9.c,o=q.length,n=b9.d,m=n.length,l=t.length,k=0;k<b6;k=i){if(!(k<o))return A.a(q,k)
j=q[k]
i=k+1
if(!(i<o))return A.a(q,i)
for(;j<q[i];++j){if(!(j>=0&&j<m))return A.a(n,j)
h=n[j]*b6+k
if(!(h>=0&&h<b8))return A.a(p,h)
g=p[h]
if(!(j<l))return A.a(t,j)
f=t[j]
if(!(h<b8))return A.a(p,h)
p[h]=g+f}}e=A.es(p,b7,b6,null,c4,c5,c3)
b8=e.c
if(b8||e.e||!e.d){t=new Float64Array(A.G(c0))
if(b8)b8=B.k
else b8=e.e?B.j:B.e
return r.$3(t,e.a,b8)}d=new Float64Array(A.G(c0))
c=new A.e5(d,b7,p,b6)
for(b8=e.a,j=0;j<b8;++j)c.$1(j)
B.b.T(d,0,b8,0)
for(j=b8-1;j>=0;--j)c.$1(j)
return r.$4(d,b8,B.d,b8)}b=new Float64Array(b6)
b9.U(c0,b)
a=A.M(b)
if(a<=c4*s)return r.$3(new Float64Array(A.G(c0)),0,B.d)
a0=new Float64Array(b6)
a1=new Float64Array(A.G(b))
a2=new Float64Array(b6)
a3=new Float64Array(b6)
a4=new Float64Array(b6)
a5=new Float64Array(b7)
a6=new Float64Array(b6)
for(q=a1.length,o=b9.c,n=o.length,m=t.length,k=0;k<b6;k=i){if(!(k<n))return A.a(o,k)
j=o[k]
i=k+1
if(!(i<n))return A.a(o,i)
a7=0
for(;j<o[i];++j){if(!(j>=0&&j<m))return A.a(t,j)
l=t[j]
a7+=l*l}l=a7===0?1:a7
if(!(k<b6))return A.a(a6,k)
a6[k]=l
if(!(k<q))return A.a(a1,k)
l=a1[k]
h=a6[k]
if(!(k<b6))return A.a(a2,k)
a2[k]=l/h
h=a2[k]
if(!(k<b6))return A.a(a3,k)
a3[k]=h}a8=A.a1(a1,a2)
t=c4*a
b0=0
for(;;){if(!(b0<c3)){a9=B.j
break}o=c5.$0()
if(o==null?!1:o){a9=B.k
break}b9.P(a3,a5)
b9.U(a5,a4)
b1=A.a1(a3,a4)
if(!isFinite(b1)||b1<=0||!isFinite(a8)){a9=B.e
break}b2=a8/b1
for(o=a1.$flags|0,k=0;k<b6;++k){n=a0[k]
m=a3[k]
if(!(k<b6))return A.a(a0,k)
a0[k]=n+b2*m
if(!(k<q))return A.a(a1,k)
m=a1[k]
n=a4[k]
o&2&&A.n(a1)
a1[k]=m-b2*n}if(A.M(a1)<=t){++b0
a9=B.d
break}for(k=0;k<b6;++k){if(!(k<q))return A.a(a1,k)
o=a1[k]
n=a6[k]
if(!(k<b6))return A.a(a2,k)
a2[k]=o/n}b3=A.a1(a1,a2)
b4=b3/a8
for(k=0;k<b6;++k){o=a2[k]
n=a3[k]
if(!(k<b6))return A.a(a3,k)
a3[k]=o+b4*n}++b0
a8=b3}b9.P(a0,a5)
d=new Float64Array(b7)
for(b5=0;b5<b7;++b5){if(!(b5<b8))return A.a(c0,b5)
t=c0[b5]
q=a5[b5]
if(!(b5<b7))return A.a(d,b5)
d[b5]=t-q}return r.$3(d,b0,a9)},
fw(a,b,c,d,e){var t,s,r,q,p,o=null,n=A.es(new Float64Array(A.G(a)),b,c,o,d,e,o)
if(n.c||!n.d)return o
t=n.a
s=n.b
r=u.S
q=A.E(s).h("u.E")
p=A.B(A.ct(s,0,A.dU(t,"count",r),q),r)
A.B(A.ct(s,t,o,q),r)
return new A.d2(t,p)},
es(c0,c1,c2,c3,c4,c5,c6){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6,b7,b8={},b9=J.ch(c2,u.S)
for(t=0;t<c2;++t)b9[t]=t
s=new Int32Array(A.G(b9))
r=new Float64Array(c2)
q=new Float64Array(c2)
b8.a=b8.b=b8.c=b8.d=0
p=new A.dT(b8,s)
o=new A.dS(b8,c1,c0,c2)
n=c5.$0()
if(n==null?!1:n)return p.$1$cancelled(!0)
n=c6!=null
if(n&&c6<=0&&c1>0&&c2>0)return p.$1$iterationLimit(!0)
for(m=0;m<c2;++m){l=c5.$0()
if(l==null?!1:l)return p.$1$cancelled(!0)
k=o.$2(0,m)
if(!isFinite(k))return p.$1$finite(!1)
if(!(m<c2))return A.a(q,m)
q[m]=k
if(!(m<c2))return A.a(r,m)
r[m]=k}for(l=Math.min(c1,c2),j=c0.length,i=s.length,h=s.$flags|0,g=c0.$flags|0,f=0,e=0;e<l;e=a0){d=c5.$0()
if(d==null?!1:d)return p.$1$cancelled(!0)
if(n&&e>=c6)return p.$1$iterationLimit(!0)
for(m=e,c=m,b=-1;m<c2;++m){k=r[m]
if(k>b){b=k
c=m}}d=e===0
a=!d
if(a)b=o.$2(e,c)
if(!isFinite(b))return p.$1$finite(!1)
if(d)f=b*c4
if(a)d=b<=f||b===0
else d=!1
if(d)for(m=e;m<c2;++m){d=c5.$0()
if(d==null?!1:d)return p.$1$cancelled(!0)
k=o.$2(e,m)
if(!isFinite(k))return p.$1$finite(!1)
if(!(m<c2))return A.a(q,m)
q[m]=k
if(!(m<c2))return A.a(r,m)
r[m]=k
if(k>b){b=k
c=m}}if(b<=f||b===0)break
if(c!==e){for(a0=0;a0<c1;++a0){a1=a0*c2
d=a1+e
if(!(d<j))return A.a(c0,d)
a2=c0[d]
a=a1+c
if(!(a>=0&&a<j))return A.a(c0,a)
a3=c0[a]
g&2&&A.n(c0)
c0[d]=a3
c0[a]=a2}if(!(e<i))return A.a(s,e)
a1=s[e]
if(!(c>=0&&c<i))return A.a(s,c)
d=s[c]
h&2&&A.n(s)
s[e]=d
s[c]=a1
if(!(e<c2))return A.a(r,e)
k=r[e]
if(!(e<c2))return A.a(q,e)
a4=q[e]
if(!(c<c2))return A.a(r,c)
r[e]=r[c]
if(!(c<c2))return A.a(q,c)
q[e]=q[c]
r[c]=k
q[c]=a4}d=e*c2
a=d+e
if(!(a<j))return A.a(c0,a)
a5=c0[a]
a6=a5>=0?-b:b
a7=a5-a6
a8=(a6-a5)/a6
c0.$flags&2&&A.n(c0)
c0[a]=a6
for(a0=e+1,a9=a0;a9<c1;++a9){a=a9*c2+e
if(!(a<j))return A.a(c0,a)
c0[a]=c0[a]/a7}for(m=a0;m<c2;++m){a=d+m
if(!(a<j))return A.a(c0,a)
b0=c0[a]
for(a9=a0,b1=b0;a9<c1;++a9){a3=a9*c2
b2=a3+e
if(!(b2<j))return A.a(c0,b2)
b2=c0[b2]
a3+=m
if(!(a3<j))return A.a(c0,a3)
b1+=b2*c0[a3]}b1*=a8
c0.$flags&2&&A.n(c0)
c0[a]=b0-b1
for(a9=a0;a9<c1;++a9){a3=a9*c2
b2=a3+m
if(!(b2<j))return A.a(c0,b2)
b3=c0[b2]
a3+=e
if(!(a3<j))return A.a(c0,a3)
c0[b2]=b3-c0[a3]*b1}b4=r[m]
if(b4!==0){b5=Math.abs(c0[a])/b4
b6=Math.max(0,(1-b5)*(1+b5))
b7=b4/q[m]
if(!isFinite(b6)||b6*b7*b7<=14901161193847656e-24){k=o.$2(a0,m)
if(!isFinite(k))return p.$1$finite(!1)
if(!(m<c2))return A.a(q,m)
q[m]=k
if(!(m<c2))return A.a(r,m)
r[m]=k}else{a=Math.sqrt(b6)
if(!(m<c2))return A.a(r,m)
r[m]=b4*a;++b8.b}}}if(c3!=null){d=c3.length
if(!(e<d))return A.a(c3,e)
b0=c3[e]
for(a9=a0,b1=b0;a9<c1;++a9){a=a9*c2+e
if(!(a<j))return A.a(c0,a)
a=c0[a]
if(!(a9<d))return A.a(c3,a9)
b1+=a*c3[a9]}b1*=a8
c3.$flags&2&&A.n(c3)
c3[e]=b0-b1
for(a9=a0;a9<c1;++a9){if(!(a9<d))return A.a(c3,a9)
a=c3[a9]
a3=a9*c2+e
if(!(a3<j))return A.a(c0,a3)
c3[a9]=a-c0[a3]*b1}}++b8.a}return p.$0()},
dq:function dq(a,b,c,d,e){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e},
ah:function ah(a,b){this.a=a
this.b=b},
K:function K(a,b,c){this.a=a
this.b=b
this.c=c},
c4:function c4(){},
cr:function cr(){},
bX:function bX(){},
d2:function d2(a,b){this.a=a
this.b=b},
ax:function ax(a,b){this.a=a
this.b=b},
e4:function e4(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
e5:function e5(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
bN:function bN(a,b,c,d,e,f,g,h){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h},
dT:function dT(a,b){this.a=a
this.b=b},
dS:function dS(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
aI(a,b){var t,s,r=A.d([],u.W)
for(t=0;t<3;++t){if(!(t<a.length))return A.a(a,t)
s=a[t]
if(!(t<b.length))return A.a(b,t)
r.push(s.V(0,b[t]))}return r},
ay:function ay(a,b,c){this.a=a
this.b=b
this.c=c},
bf:function bf(a){this.a=a},
d5:function d5(a){this.a=a},
bc:function bc(a,b){this.a=a
this.b=b},
be:function be(a,b){this.a=a
this.b=b},
cQ:function cQ(a,b){this.c=a
this.d=b},
cS:function cS(){},
cT:function cT(){},
cW:function cW(a){this.a=a},
cU:function cU(){},
cV:function cV(){},
cR:function cR(a,b){this.a=a
this.b=b},
ee(a,b,c,d,e){var t=u.i,s=A.B(e,t),r=e.length,q=A.B(c==null?A.a7(r,-1/0,!1,t):c,t),p=A.B(d==null?A.a7(e.length,1/0,!1,t):d,t),o=e.length
o=A.a7(o,1,!1,t)
r=new A.cb(b,s,a,q,p,A.B(o,t),new A.c7(r))
r.bb(a,b,c,null,null,d,e)
return r},
hk(a,b,c,d,e,f,g,h){var t,s=new A.du(b,d,a),r=A.B(c,u.N),q=u.i,p=A.a7(d,g,!1,q)
p=A.B(p,q)
t=A.a7(d,e,!1,q)
r=new A.aX(a,b,r,d,s,p,A.B(t,q))
r.bd(s,b,c,d,e,f,g,h)
return r},
fn(a,a0,a1,a2,a3,a4,a5,a6){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b=a4==null
if(b)t=0
else t=a5==null?B.a.a2(a2,0,new A.dR(),u.S):a5
s=A.d([],u.h)
for(b=!b,r=u.S,q=t===0,p=u.W,o=a6==null,n=0,m=0;m<a2.length;++m){if(o)l=null
else{if(!(m<a6.length))return A.a(a6,m)
k=a6[m]
l=k}if(l==null)l=n
k=A.d([],p)
j=l<0
i=0
for(;;){if(!(m<a2.length))return A.a(a2,m)
h=a2[m]
if(!(i<h.length))break
if(!b||j){h=h[i]
if(q)g=$.ag()
else g=new Float64Array(t)
k.push(new A.v(h,g))}else{h=h[i]
g=l+i
if(g<0||g>=t){A.a7(t,0,!1,r)
A.W(new A.bh(t,!0,g,null,"Index out of range"))}f=new Float64Array(t)
if(!(g>=0&&g<t))return A.a(f,g)
f[g]=1
k.push(new A.v(h,f))}++i}B.a.k(s,k)
if(!(m<a2.length))return A.a(a2,m)
n+=a2[m].length}e=a1.$1(s)
b=e.length
if(b!==a0)throw A.b(A.am("Residual "+a+" returned "+b+" components; expected "+a0+"."))
for(r=a2.length,q=a3.$flags|0,d=0;d<a0;++d){if(!(d<b))return A.a(e,d)
p=e[d]
q&2&&A.n(a3)
if(!(d<a3.length))return A.a(a3,d)
a3[d]=p.a
if(a4==null)continue
if(e[d].b.length!==t)throw A.b(A.am("Residual "+a+" returned a mismatched Dual dimension."))
for(p=a4.length,n=0,m=0;m<r;++m){if(o)l=null
else{if(!(m<a6.length))return A.a(a6,m)
k=a6[m]
l=k}if(l==null)l=n
k=a2[m]
n+=k.length
if(l<0)continue
for(i=0;j=k.length,i<j;++i){if(!(m<p))return A.a(a4,m)
h=a4[m]
j=d*j+i
g=e[d].b
c=l+i
if(!(c<g.length))return A.a(g,c)
c=g[c]
h.$flags&2&&A.n(h)
if(!(j<h.length))return A.a(h,j)
h[j]=c}}}},
h5(a){var t=u.N,s=u.S
s=new A.cG(a.a,a.b,A.F(t,s),A.F(t,s),A.F(s,u.bz),A.F(s,s),A.d([],u.e))
s.ba(a)
return s},
eQ(a,b,c,d){var t=u.i,s=A.B(c,t)
t=new A.bd(b,s,d,A.B(a==null?A.a7(c.length,1,!1,t):a,t))
t.bc(a,b,c,d)
return t},
id(a,b){var t,s,r,q,p,o,n=u.z
n=A.F(n,n)
for(t=a.a,s=t.length,r=u.i,q=0;q<s;++q){p=t[q]
if(!(q<b.length))return A.a(b,q)
o=A.bq(b[q],!1,r)
o.$flags=3
n.l(0,p.a,o)}return A.eM(n,u.N,u.o)},
dQ(a){var t,s,r=A.d([],u.w)
for(t=a.length,s=0;s<a.length;a.length===t||(0,A.i)(a),++s)r.push(new Float64Array(A.G(a[s])))
return r},
ib(a,b){var t,s,r=a.length,q=b.length
if(r!==q)return!1
for(t=0;t<r;++t){s=a[t]
if(!(t<q))return A.a(b,t)
if(s!==b[t])return!1}return!0},
i8(a,b,c){},
ca:function ca(){},
cX:function cX(){},
c7:function c7(a){this.a=a},
cb:function cb(a,b,c,d,e,f,g){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g},
cZ:function cZ(){},
bg:function bg(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
d3:function d3(){},
d4:function d4(){},
aX:function aX(a,b,c,d,e,f,g){var _=this
_.r=a
_.a=b
_.b=c
_.c=d
_.d=e
_.e=f
_.f=g},
du:function du(a,b,c){this.a=a
this.b=b
this.c=c},
dR:function dR(){},
cY:function cY(a,b){this.a=a
this.b=b},
cG:function cG(a,b,c,d,e,f,g){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g},
cN:function cN(a){this.a=a},
cH:function cH(a){this.a=a},
cI:function cI(){},
cJ:function cJ(a){this.a=a},
cK:function cK(){},
cL:function cL(){},
cM:function cM(){},
cO:function cO(){},
ai:function ai(a,b){this.a=a
this.b=b},
cd:function cd(a,b,c,d,e,f,g,h,i){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.x=i},
bd:function bd(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
d_:function d_(){},
d0:function d0(){},
cc:function cc(a,b,c,d,e,f,g,h){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h},
a_:function a_(a,b){this.a=a
this.b=b},
d1:function d1(){},
aw:function aw(a,b,c){this.a=a
this.d=b
this.f=c},
d6:function d6(a,b,c,d){var _=this
_.a=a
_.c=b
_.d=c
_.e=d},
d7:function d7(a,b,c){var _=this
_.a=a
_.b=$
_.c=null
_.d=$
_.e=b
_.f=c
_.r=null
_.w=0
_.x=!1},
aF:function aF(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
az:function az(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.f=_.e=0
_.w=_.r=$},
bU:function bU(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=$
_.f=null
_.r=!1},
dO:function dO(a,b,c,d,e,f,g,h,i,j,k,l,m){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.x=i
_.y=j
_.z=k
_.Q=l
_.as=m},
dC:function dC(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
ao:function ao(a,b,c){this.a=a
this.b=b
this.c=c},
dB:function dB(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
cD:function cD(a,b,c,d,e,f,g,h,i,j,k,l,m){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.x=i
_.y=j
_.z=k
_.Q=l
_.as=m
_.cy=_.cx=_.CW=_.ch=_.ay=_.ax=_.at=null
_.ok=_.k4=_.k3=_.k2=_.k1=_.id=_.go=_.fy=_.fx=_.fr=_.dy=_.dx=_.db=0},
dG:function dG(a){this.a=a},
dH:function dH(){},
dJ:function dJ(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
dI:function dI(a){this.a=a},
dK:function dK(){},
dE:function dE(a){this.a=a},
dF:function dF(a){this.a=a},
iI(c4){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6,b7,b8,b9,c0=null,c1="length",c2="Duplicate geometric parameter ",c3="other"
try{t=u.cg.a(B.i.bJ(c4,c0))
a8=u.j
s=a8.a(J.o(t,"points"))
r=a8.a(J.o(t,"constraints"))
q=u.cO.a(J.o(t,"target"))
if(J.z(s)<3||J.fT(r))throw A.b(B.q)
if(J.z(s)>32||J.z(r)>48){k=B.i.a_(A.cl(["status","too-large","points",J.z(s),"constraints",J.z(r)],u.N,u.K),c0)
return k}p=0
for(;;){a9=p
b0=J.z(r)
if(typeof a9!=="number")return a9.G()
if(!(a9<b0))break
o=J.o(r,p)
if(J.au(J.o(o,"kind"),c1)&&A.aH(J.o(o,c1))<0.01){k=B.i.a_(A.cl(["status","below-minimum","relation",p],u.N,u.K),c0)
return k}a9=p
if(typeof a9!=="number")return a9.A()
p=a9+1}a9=u.N
b0=u._
b1=u.A
b2=!0
if(isFinite(1e-7))b2=!isFinite(1e-9)
if(b2)A.W(A.l("Geometry tolerances must be finite and positive."))
n=new A.cQ(A.F(a9,b0),A.F(a9,b1))
m=n.c3("origin",B.a7,!0)
l=new A.be(m,B.a8.av())
k=A.d([],u.k)
j=0
b2=u.n
b3=isFinite(0)
for(;;){b4=j
b5=J.z(s)
if(typeof b4!=="number")return b4.G()
if(!(b4<b5))break
b4="p"+A.j(j)
b5=A.aH(J.o(J.o(s,j),0))
b6=A.aH(J.o(J.o(s,j),1))
b7=J.au(j,0)
if(!(isFinite(b5)&&isFinite(b6)&&b3))A.W(A.l("A point must be finite."))
b5=A.ee(b7,b4,c0,c0,A.d([b5,b6,0],b2))
b6=n.c
b7=b5.a
if(b6.D(b7))A.W(A.l(c2+b7+"."))
b6.l(0,b7,b5)
J.b4(k,new A.bf(b4))
b4=j
if(typeof b4!=="number")return b4.A()
j=b4+1}i=k
h=1
for(;;){k=h
b3=J.z(i)
if(typeof k!=="number")return k.G()
if(!(k<b3))break
n.aw("xy"+A.j(h),J.o(i,h),l)
k=h
if(typeof k!=="number")return k.A()
h=k+1}g=new A.e9(i)
f=0
for(;;){k=f
b3=J.z(r)
if(typeof k!=="number")return k.G()
if(!(k<b3))break
e=J.o(r,f)
d="constraint"+A.j(f)
c=g.$1(A.x(J.o(e,"edge")))
switch(J.o(e,"kind")){case"horizontal":n.aw(d,c.b,new A.be(c.a,B.a9.av()))
break
case"vertical":n.aw(d,c.b,new A.be(c.a,B.aa.av()))
break
case"length":b=A.aH(J.o(e,c1))
k=c.a
b3=c.b
b4="length"+A.j(f)
b5=A.d([A.ad(b)],b2)
b6=A.d([0.01],b2)
b5=A.ee(!0,b4,b6,c0,b5)
b6=n.c
b7=b5.a
if(b6.D(b7))A.W(A.l(c2+b7+"."))
b6.l(0,b7,b5)
n.bL(d,k,b3,new A.d5(b4))
break
case"parallel":n.c0(d,c,g.$1(A.x(J.o(e,c3))))
break
case"perpendicular":n.c1(d,c,g.$1(A.x(J.o(e,c3))))
break
case"equal":n.bO(d,c,g.$1(A.x(J.o(e,c3))))
break
default:throw A.b(B.q)}k=f
if(typeof k!=="number")return k.A()
f=k+1}a=A.d([],u.u)
if(q!=null){a0=A.x(q.j(0,"index"))
a1=a8.a(q.j(0,"point"))
k=a0
if(typeof k!=="number")return k.G()
if(!(k<1)){k=a0
a8=J.z(i)
if(typeof k!=="number")return k.cd()
k=k>=a8||J.z(a1)!==2}else k=!0
if(k)throw A.b(B.q)
J.b4(a,A.eQ(c0,J.o(i,a0).a,A.d([A.aH(J.o(a1,0)),A.aH(J.o(a1,1)),0],b2),1))}k=n
a8=k.c
k=k.d
b1=A.h5(new A.cY(A.B(new A.Y(a8,A.t(a8).h("Y<2>")),b0),A.B(new A.Y(k,A.t(k).h("Y<2>")),b1)))
k=u.S
b0=new A.d7(b1,A.df(k),A.F(k,u.M))
b0.be(b1,c0)
a2=b0.b3(a)
if(a2.a!==B.n){a3=A.d([],u.O)
a2.d.J(0,new A.e7(a3))
J.fX(a3,new A.e8())
a6=a2.a
a4=A.d([],u.t)
for(a8=a3,a8=A.ct(a8,0,A.dU(4,"count",k),A.A(a8).c),k=a8.$ti,a8=new A.a6(a8,a8.gm(0),k.h("a6<Q.E>")),k=k.h("Q.E");a8.n();){b0=a8.d
a5=b0==null?k.a(b0):b0
J.b4(a4,a5.a)}k=B.i.a_(A.cl(["status","unsolved","cause",a6.b,"relations",a4],a9,u.K),c0)
return k}k=a2.gbZ()
a6=A.d([],u.D)
for(a4=i,a8=a4.length,b8=0;b8<a4.length;a4.length===a8||(0,A.i)(a4),++b8){a7=a4[b8]
b0=a2.c.j(0,a7.a)
b0.toString
J.b4(a6,J.fY(b0,2).c7(0))}k=B.i.a_(A.cl(["status","solved","degrees",k,"points",a6],a9,u.X),c0)
return k}catch(b9){k=u.N
k=B.i.a_(A.cl(["status","unsolved"],k,k),c0)
return k}},
iD(){var t,s=new A.e2()
if(typeof s=="function")A.W(A.l("Attempting to rewrap a JS function."))
t=function(a,b){return function(c){return a(b,c,arguments.length)}}(A.hL,s)
t[$.eE()]=s
v.G.solveBrickwrightOutline=t},
e9:function e9(a){this.a=a},
e7:function e7(a){this.a=a},
e6:function e6(){},
e8:function e8(){},
e2:function e2(){},
fD(a){return v.mangledGlobalNames[a]},
iJ(a){throw A.w(A.eU(a),new Error())},
b3(){throw A.w(A.ha(""),new Error())},
eC(){throw A.w(A.h9(""),new Error())},
iK(){throw A.w(A.eU(""),new Error())},
hL(a,b,c){u.Z.a(a)
if(A.x(c)>=1)return a.$1(b)
return a.$0()},
fz(a,b,c){A.ik(c,u.H,"T","max")
return Math.max(c.a(a),c.a(b))}},B={}
var w=[A,J,B]
var $={}
A.ei.prototype={}
J.cf.prototype={
N(a,b){return a===b},
gu(a){return A.co(a)},
i(a){return"Instance of '"+A.cp(a)+"'"},
gL(a){return A.ae(A.et(this))}}
J.bi.prototype={
i(a){return String(a)},
a6(a,b){A.fi(b)
return b&&a},
gu(a){return a?519018:218159},
gL(a){return A.ae(u.y)},
$iI:1,
$ip:1}
J.bk.prototype={
N(a,b){return null==b},
i(a){return"null"},
gu(a){return 0},
$iI:1}
J.bm.prototype={$iO:1}
J.aj.prototype={
gu(a){return 0},
i(a){return String(a)}}
J.cn.prototype={}
J.bE.prototype={}
J.a4.prototype={
i(a){var t=a[$.fF()]
if(t==null)t=a[$.eE()]
if(t==null)return this.b8(a)
return"JavaScript function for "+J.bW(t)},
$ia3:1}
J.aQ.prototype={
gu(a){return 0},
i(a){return String(a)}}
J.aS.prototype={
gu(a){return 0},
i(a){return String(a)}}
J.k.prototype={
k(a,b){A.A(a).c.a(b)
a.$flags&1&&A.n(a,29)
a.push(b)},
M(a,b){A.A(a).h("e<1>").a(b)
a.$flags&1&&A.n(a,"addAll",2)
this.bi(a,b)
return},
bi(a,b){var t,s
u.b.a(b)
t=b.length
if(t===0)return
if(a===b)throw A.b(A.N(a))
for(s=0;s<t;++s)a.push(b[s])},
aV(a,b,c){var t=A.A(a)
return new A.a9(a,t.B(c).h("1(2)").a(b),t.h("@<1>").B(c).h("a9<1,2>"))},
bY(a,b){var t,s=A.a7(a.length,"",!1,u.N)
for(t=0;t<a.length;++t)this.l(s,t,A.j(a[t]))
return s.join(b)},
aZ(a,b){return A.ct(a,0,A.dU(b,"count",u.S),A.A(a).c)},
a2(a,b,c,d){var t,s,r
d.a(b)
A.A(a).B(d).h("1(1,2)").a(c)
t=a.length
for(s=b,r=0;r<t;++r){s=c.$2(s,a[r])
if(a.length!==t)throw A.b(A.N(a))}return s},
I(a,b){if(!(b>=0&&b<a.length))return A.a(a,b)
return a[b]},
gaR(a){if(a.length>0)return a[0]
throw A.b(A.d8())},
O(a,b){var t,s
A.A(a).h("p(1)").a(b)
t=a.length
for(s=0;s<t;++s){if(b.$1(a[s]))return!0
if(a.length!==t)throw A.b(A.N(a))}return!1},
b4(a,b){var t,s,r,q,p,o=A.A(a)
o.h("c(1,1)?").a(b)
a.$flags&2&&A.n(a,"sort")
t=a.length
if(t<2)return
if(t===2){s=a[0]
r=a[1]
o=b.$2(s,r)
if(typeof o!=="number")return o.b1()
if(o>0){a[0]=r
a[1]=s}return}q=0
if(o.c.b(null))for(p=0;p<a.length;++p)if(a[p]===void 0){a[p]=null;++q}a.sort(A.il(b,2))
if(q>0)this.bz(a,q)},
bz(a,b){var t,s=a.length
for(;t=s-1,s>0;s=t)if(a[t]===null){a[t]=void 0;--b
if(b===0)break}},
bS(a,b){var t,s=a.length
if(0>=s)return-1
for(t=0;t<s;++t){if(!(t<a.length))return A.a(a,t)
if(J.au(a[t],b))return t}return-1},
gF(a){return a.length===0},
gaU(a){return a.length!==0},
i(a){return A.eh(a,"[","]")},
gq(a){return new J.av(a,a.length,A.A(a).h("av<1>"))},
gu(a){return A.co(a)},
gm(a){return a.length},
j(a,b){A.x(b)
if(!(b>=0&&b<a.length))throw A.b(A.cE(a,b))
return a[b]},
l(a,b,c){A.A(a).c.a(c)
a.$flags&2&&A.n(a)
if(!(b>=0&&b<a.length))throw A.b(A.cE(a,b))
a[b]=c},
bT(a,b){var t
A.A(a).h("p(1)").a(b)
if(0>=a.length)return-1
for(t=0;t<a.length;++t)if(b.$1(a[t]))return t
return-1},
$ie:1,
$if:1}
J.cg.prototype={
c9(a){var t,s,r
if(!Array.isArray(a))return null
t=a.$flags|0
if((t&4)!==0)s="const, "
else if((t&2)!==0)s="unmodifiable, "
else s=(t&1)!==0?"fixed, ":""
r="Instance of '"+A.cp(a)+"'"
if(s==="")return r
return r+" ("+s+"length: "+a.length+")"}}
J.d9.prototype={}
J.av.prototype={
gp(){var t=this.d
return t==null?this.$ti.c.a(t):t},
n(){var t,s=this,r=s.a,q=r.length
if(s.b!==q){r=A.i(r)
throw A.b(r)}t=s.c
if(t>=q){s.d=null
return!1}s.d=r[t]
s.c=t+1
return!0},
$iL:1}
J.bl.prototype={
a1(a,b){var t
A.aH(b)
if(a<b)return-1
else if(a>b)return 1
else if(a===b){if(a===0){t=this.gau(b)
if(this.gau(a)===t)return 0
if(this.gau(a))return-1
return 1}return 0}else if(isNaN(a)){if(isNaN(b))return 0
return 1}else return-1},
gau(a){return a===0?1/a<0:a<0},
bR(a){var t,s
if(a>=0){if(a<=2147483647)return a|0}else if(a>=-2147483648){t=a|0
return a===t?t:t-1}s=Math.floor(a)
if(isFinite(s))return s
throw A.b(A.cx(""+a+".floor()"))},
ao(a,b,c){if(this.a1(b,c)>0)throw A.b(A.fv(b))
if(this.a1(a,b)<0)return b
if(this.a1(a,c)>0)return c
return a},
i(a){if(a===0&&1/a<0)return"-0.0"
else return""+a},
gu(a){var t,s,r,q,p=a|0
if(a===p)return p&536870911
t=Math.abs(a)
s=Math.log(t)/0.6931471805599453|0
r=Math.pow(2,s)
q=t<1?t/r:r/t
return((q*9007199254740992|0)+(q*3542243181176521|0))*599197+s*1259&536870911},
b2(a,b){var t=a%b
if(t===0)return 0
if(t>0)return t
return t+b},
am(a,b){return(a|0)===a?a/b|0:this.bG(a,b)},
bG(a,b){var t=a/b
if(t>=-2147483648&&t<=2147483647)return t|0
if(t>0){if(t!==1/0)return Math.floor(t)}else if(t>-1/0)return Math.ceil(t)
throw A.b(A.cx("Result of truncating division is "+A.j(t)+": "+A.j(a)+" ~/ "+b))},
aO(a,b){var t
if(a>0)t=this.bC(a,b)
else{t=b>31?31:b
t=a>>t>>>0}return t},
bC(a,b){return b>31?0:a>>>b},
gL(a){return A.ae(u.H)},
$ih:1,
$iaf:1}
J.bj.prototype={
gL(a){return A.ae(u.S)},
$iI:1,
$ic:1}
J.ci.prototype={
gL(a){return A.ae(u.i)},
$iI:1}
J.aP.prototype={
b5(a,b){var t=b.length
if(t>a.length)return!1
return b===a.substring(0,t)},
X(a,b,c){return a.substring(b,A.el(b,c,a.length))},
b7(a,b){return this.X(a,b,null)},
t(a,b){var t,s
if(0>=b)return""
if(b===1||a.length===0)return a
if(b!==b>>>0)throw A.b(B.J)
for(t=a,s="";;){if((b&1)===1)s=t+s
b=b>>>1
if(b===0)break
t+=t}return s},
c_(a,b,c){var t=b-a.length
if(t<=0)return a
return this.t(c,t)+a},
i(a){return a},
gu(a){var t,s,r
for(t=a.length,s=0,r=0;r<t;++r){s=s+a.charCodeAt(r)&536870911
s=s+((s&524287)<<10)&536870911
s^=s>>6}s=s+((s&67108863)<<3)&536870911
s^=s>>11
return s+((s&16383)<<15)&536870911},
gL(a){return A.ae(u.N)},
gm(a){return a.length},
j(a,b){A.x(b)
if(b>=a.length)throw A.b(A.cE(a,b))
return a[b]},
$iI:1,
$ieY:1,
$im:1}
A.aT.prototype={
i(a){return"LateInitializationError: "+this.a}}
A.dp.prototype={}
A.bb.prototype={}
A.Q.prototype={
gq(a){var t=this
return new A.a6(t,t.gm(t),A.t(t).h("a6<Q.E>"))},
gF(a){return this.gm(this)===0}}
A.bC.prototype={
gbo(){var t=J.z(this.a),s=this.c
if(s==null||s>t)return t
return s},
gbE(){var t=J.z(this.a),s=this.b
if(s>t)return t
return s},
gm(a){var t,s=J.z(this.a),r=this.b
if(r>=s)return 0
t=this.c
if(t==null||t>=s)return s-r
return t-r},
I(a,b){var t=this,s=t.gbE()+b
if(b<0||s>=t.gbo())throw A.b(A.ef(b,t.gm(0),t,"index"))
return J.eG(t.a,s)},
c8(a,b){var t,s,r,q=this,p=q.b,o=q.a,n=J.cF(o),m=n.gm(o),l=q.c
if(l!=null&&l<m)m=l
t=m-p
if(t<=0){o=q.$ti.c
return b?J.eS(0,o):J.eR(0,o)}s=A.a7(t,n.I(o,p),b,q.$ti.c)
for(r=1;r<t;++r){B.a.l(s,r,n.I(o,p+r))
if(n.gm(o)<m)throw A.b(A.N(q))}return s},
c7(a){return this.c8(0,!0)}}
A.a6.prototype={
gp(){var t=this.d
return t==null?this.$ti.c.a(t):t},
n(){var t,s=this,r=s.a,q=J.cF(r),p=q.gm(r)
if(s.b!==p)throw A.b(A.N(r))
t=s.c
if(t>=p){s.d=null
return!1}s.d=q.I(r,t);++s.c
return!0},
$iL:1}
A.a9.prototype={
gm(a){return J.z(this.a)},
I(a,b){return this.b.$1(J.eG(this.a,b))}}
A.ac.prototype={
gq(a){return new A.bH(J.b5(this.a),this.b,this.$ti.h("bH<1>"))}}
A.bH.prototype={
n(){var t,s
for(t=this.a,s=this.b;t.n();)if(s.$1(t.gp()))return!0
return!1},
gp(){return this.a.gp()},
$iL:1}
A.X.prototype={
sm(a,b){throw A.b(A.cx("Cannot change the length of a fixed-length list"))},
k(a,b){A.E(a).h("X.E").a(b)
throw A.b(A.cx("Cannot add to a fixed-length list"))}}
A.aE.prototype={$r:"+(1,2,3)",$s:1}
A.b7.prototype={}
A.b6.prototype={
gF(a){return this.b.length===0},
i(a){return A.dh(this)},
$iR:1}
A.b9.prototype={
gm(a){return this.b.length},
gbr(){var t=this.$keys
if(t==null){t=Object.keys(this.a)
this.$keys=t}return t},
D(a){if(typeof a!="string")return!1
if("__proto__"===a)return!1
return this.a.hasOwnProperty(a)},
j(a,b){if(!this.D(b))return null
return this.b[this.a[b]]},
J(a,b){var t,s,r,q
this.$ti.h("~(1,2)").a(b)
t=this.gbr()
s=this.b
for(r=t.length,q=0;q<r;++q)b.$2(t[q],s[q])}}
A.bI.prototype={
gp(){var t=this.d
return t==null?this.$ti.c.a(t):t},
n(){var t=this,s=t.c
if(s>=t.b){t.d=null
return!1}t.d=t.a[s]
t.c=s+1
return!0},
$iL:1}
A.b8.prototype={
k(a,b){A.t(this).c.a(b)
A.eN()},
aY(a,b){A.eN()}}
A.ba.prototype={
gm(a){return this.b},
gq(a){var t,s=this,r=s.$keys
if(r==null){r=Object.keys(s.a)
s.$keys=r}t=r
return new A.bI(t,t.length,s.$ti.h("bI<1>"))}}
A.ce.prototype={
N(a,b){if(b==null)return!1
return b instanceof A.aO&&this.a.N(0,b.a)&&A.ey(this)===A.ey(b)},
gu(a){return A.eX(this.a,A.ey(this),B.o,B.o)},
i(a){var t=B.a.bY([A.ae(this.$ti.c)],", ")
return this.a.i(0)+" with "+("<"+t+">")}}
A.aO.prototype={
$2(a,b){return this.a.$1$2(a,b,this.$ti.y[0])},
$S(){return A.iA(A.dV(this.a),this.$ti)}}
A.dk.prototype={
$0(){return B.m.bR(1000*this.a.now())},
$S:2}
A.bz.prototype={}
A.ds.prototype={
K(a){var t,s,r=this,q=new RegExp(r.a).exec(a)
if(q==null)return null
t=Object.create(null)
s=r.b
if(s!==-1)t.arguments=q[s+1]
s=r.c
if(s!==-1)t.argumentsExpr=q[s+1]
s=r.d
if(s!==-1)t.expr=q[s+1]
s=r.e
if(s!==-1)t.method=q[s+1]
s=r.f
if(s!==-1)t.receiver=q[s+1]
return t}}
A.bx.prototype={
i(a){return"Null check operator used on a null value"}}
A.cj.prototype={
i(a){var t,s=this,r="NoSuchMethodError: method not found: '",q=s.b
if(q==null)return"NoSuchMethodError: "+s.a
t=s.c
if(t==null)return r+q+"' ("+s.a+")"
return r+q+"' on '"+t+"' ("+s.a+")"}}
A.cw.prototype={
i(a){var t=this.a
return t.length===0?"Error":"Error: "+t}}
A.dj.prototype={
i(a){return"Throw of null ('"+(this.a===null?"null":"undefined")+"' from JavaScript)"}}
A.H.prototype={
i(a){var t=this.constructor,s=t==null?null:t.name
return"Closure '"+A.fE(s==null?"unknown":s)+"'"},
$ia3:1,
gcc(){return this},
$C:"$1",
$R:1,
$D:null}
A.c_.prototype={$C:"$0",$R:0}
A.c0.prototype={$C:"$2",$R:2}
A.cu.prototype={}
A.cs.prototype={
i(a){var t=this.$static_name
if(t==null)return"Closure of unknown static method"
return"Closure '"+A.fE(t)+"'"}}
A.aN.prototype={
N(a,b){if(b==null)return!1
if(this===b)return!0
if(!(b instanceof A.aN))return!1
return this.$_target===b.$_target&&this.a===b.a},
gu(a){return(A.fA(this.a)^A.co(this.$_target))>>>0},
i(a){return"Closure '"+this.$_name+"' of "+("Instance of '"+A.cp(this.a)+"'")}}
A.cq.prototype={
i(a){return"RuntimeError: "+this.a}}
A.a5.prototype={
gm(a){return this.a},
gF(a){return this.a===0},
gW(){return new A.P(this,A.t(this).h("P<1>"))},
D(a){var t,s
if(typeof a=="string"){t=this.b
if(t==null)return!1
return t[a]!=null}else if(typeof a=="number"&&(a&0x3fffffff)===a){s=this.c
if(s==null)return!1
return s[a]!=null}else return this.bU(a)},
bU(a){var t=this.d
if(t==null)return!1
return this.aq(this.aG(t,a),a)>=0},
j(a,b){var t,s,r,q,p=null
if(typeof b=="string"){t=this.b
if(t==null)return p
s=t[b]
r=s==null?p:s.b
return r}else if(typeof b=="number"&&(b&0x3fffffff)===b){q=this.c
if(q==null)return p
s=q[b]
r=s==null?p:s.b
return r}else return this.bV(b)},
bV(a){var t,s,r=this.d
if(r==null)return null
t=this.aG(r,a)
s=this.aq(t,a)
if(s<0)return null
return t[s].b},
l(a,b,c){var t,s,r=this,q=A.t(r)
q.c.a(b)
q.y[1].a(c)
if(typeof b=="string"){t=r.b
r.aC(t==null?r.b=r.ah():t,b,c)}else if(typeof b=="number"&&(b&0x3fffffff)===b){s=r.c
r.aC(s==null?r.c=r.ah():s,b,c)}else r.bW(b,c)},
bW(a,b){var t,s,r,q,p=this,o=A.t(p)
o.c.a(a)
o.y[1].a(b)
t=p.d
if(t==null)t=p.d=p.ah()
s=p.aS(a)
r=t[s]
if(r==null)t[s]=[p.a8(a,b)]
else{q=p.aq(r,a)
if(q>=0)r[q].b=b
else r.push(p.a8(a,b))}},
a4(a,b){var t,s,r=this,q=A.t(r)
q.c.a(a)
q.h("2()").a(b)
if(r.D(a)){t=r.j(0,a)
return t==null?q.y[1].a(t):t}s=b.$0()
r.l(0,a,s)
return s},
J(a,b){var t,s,r=this
A.t(r).h("~(1,2)").a(b)
t=r.e
s=r.r
while(t!=null){b.$2(t.a,t.b)
if(s!==r.r)throw A.b(A.N(r))
t=t.c}},
aC(a,b,c){var t,s=A.t(this)
s.c.a(b)
s.y[1].a(c)
t=a[b]
if(t==null)a[b]=this.a8(b,c)
else t.b=c},
a8(a,b){var t=this,s=A.t(t),r=new A.dd(s.c.a(a),s.y[1].a(b))
if(t.e==null)t.e=t.f=r
else t.f=t.f.c=r;++t.a
t.r=t.r+1&1073741823
return r},
aS(a){return J.U(a)&1073741823},
aG(a,b){return a[this.aS(b)]},
aq(a,b){var t,s
if(a==null)return-1
t=a.length
for(s=0;s<t;++s)if(J.au(a[s].a,b))return s
return-1},
i(a){return A.dh(this)},
ah(){var t=Object.create(null)
t["<non-identifier-key>"]=t
delete t["<non-identifier-key>"]
return t},
$ieV:1}
A.dd.prototype={}
A.P.prototype={
gm(a){return this.a.a},
gF(a){return this.a.a===0},
gq(a){var t=this.a
return new A.bo(t,t.r,t.e,this.$ti.h("bo<1>"))}}
A.bo.prototype={
gp(){return this.d},
n(){var t,s=this,r=s.a
if(s.b!==r.r)throw A.b(A.N(r))
t=s.c
if(t==null){s.d=null
return!1}else{s.d=t.a
s.c=t.c
return!0}},
$iL:1}
A.Y.prototype={
gm(a){return this.a.a},
gq(a){var t=this.a
return new A.bp(t,t.r,t.e,this.$ti.h("bp<1>"))}}
A.bp.prototype={
gp(){return this.d},
n(){var t,s=this,r=s.a
if(s.b!==r.r)throw A.b(A.N(r))
t=s.c
if(t==null){s.d=null
return!1}else{s.d=t.b
s.c=t.c
return!0}},
$iL:1}
A.dZ.prototype={
$1(a){return this.a(a)},
$S:3}
A.e_.prototype={
$2(a,b){return this.a(a,b)},
$S:8}
A.e0.prototype={
$1(a){return this.a(A.ar(a))},
$S:9}
A.aD.prototype={
i(a){return this.aP(!1)},
aP(a){var t,s,r,q,p,o=this.bp(),n=this.aH(),m=(a?"Record ":"")+"("
for(t=o.length,s="",r=0;r<t;++r,s=", "){m+=s
q=o[r]
if(typeof q=="string")m=m+q+": "
if(!(r<n.length))return A.a(n,r)
p=n[r]
m=a?m+A.f_(p):m+A.j(p)}m+=")"
return m.charCodeAt(0)==0?m:m},
bp(){var t,s=this.$s
while($.dD.length<=s)B.a.k($.dD,null)
t=$.dD[s]
if(t==null){t=this.bm()
B.a.l($.dD,s,t)}return t},
bm(){var t,s,r,q=this.$r,p=q.indexOf("("),o=q.substring(1,p),n=q.substring(p),m=n==="()"?0:n.replace(/[^,]/g,"").length+1,l=u.K,k=J.ch(m,l)
for(t=0;t<m;++t)k[t]=t
if(o!==""){s=o.split(",")
t=s.length
for(r=m;t>0;){--r;--t
B.a.l(k,r,s[t])}}return A.B(k,l)}}
A.aY.prototype={
aH(){return[this.a,this.b,this.c]},
N(a,b){var t=this
if(b==null)return!1
return b instanceof A.aY&&t.$s===b.$s&&J.au(t.a,b.a)&&J.au(t.b,b.b)&&J.au(t.c,b.c)},
gu(a){var t=this
return A.eX(t.$s,t.a,t.b,t.c)}}
A.aV.prototype={
gL(a){return B.a3},
$iI:1}
A.bv.prototype={
bq(a,b,c,d){var t=A.aa(b,0,c,d,null)
throw A.b(t)},
aE(a,b,c,d){if(b>>>0!==b||b>c)this.bq(a,b,c,d)}}
A.a0.prototype={
gm(a){return a.length},
bB(a,b,c,d,e){var t,s,r=a.length
this.aE(a,b,r,"start")
this.aE(a,c,r,"end")
if(b>c)throw A.b(A.aa(b,0,c,null,null))
t=c-b
s=d.length
if(s-e<t)throw A.b(A.am("Not enough elements"))
if(e!==0||s!==t)d=d.subarray(e,e+t)
a.set(d,b)},
$iaR:1}
A.bt.prototype={
j(a,b){A.x(b)
A.er(b,a,a.length)
return a[b]},
l(a,b,c){A.ad(c)
a.$flags&2&&A.n(a)
A.er(b,a,a.length)
a[b]=c},
a7(a,b,c,d){u.l.a(d)
a.$flags&2&&A.n(a,5)
this.bB(a,b,c,d,0)
return},
$ie:1,
$if:1}
A.bu.prototype={
a7(a,b,c,d){u.Y.a(d)
a.$flags&2&&A.n(a,5)
this.b9(a,b,c,d,0)},
$ie:1,
$if:1}
A.br.prototype={
gL(a){return B.a4},
$iI:1,
$iC:1}
A.bs.prototype={
gL(a){return B.a5},
j(a,b){A.x(b)
A.er(b,a,a.length)
return a[b]},
$iI:1,
$ieg:1}
A.bJ.prototype={}
A.bK.prototype={}
A.bL.prototype={}
A.bM.prototype={}
A.Z.prototype={
h(a){return A.bS(v.typeUniverse,this,a)},
B(a){return A.ff(v.typeUniverse,this,a)}}
A.cz.prototype={}
A.dL.prototype={
i(a){return A.J(this.a,null)}}
A.cy.prototype={
i(a){return this.a}}
A.aZ.prototype={}
A.aG.prototype={
gp(){var t=this.b
return t==null?this.$ti.c.a(t):t},
bA(a,b){var t,s,r
a=A.x(a)
b=b
t=this.a
for(;;)try{s=t(this,a,b)
return s}catch(r){b=r
a=1}},
n(){var t,s,r,q,p=this,o=null,n=0
for(;;){t=p.d
if(t!=null)try{if(t.n()){p.b=t.gp()
return!0}else p.d=null}catch(s){o=s
n=1
p.d=null}r=p.bA(n,o)
if(1===r)return!0
if(0===r){p.b=null
q=p.e
if(q==null||q.length===0){p.a=A.f9
return!1}if(0>=q.length)return A.a(q,-1)
p.a=q.pop()
n=0
o=null
continue}if(2===r){n=0
o=null
continue}if(3===r){o=p.c
p.c=null
q=p.e
if(q==null||q.length===0){p.b=null
p.a=A.f9
throw o
return!1}if(0>=q.length)return A.a(q,-1)
p.a=q.pop()
n=1
continue}throw A.b(A.am("sync*"))}return!1},
an(a){var t,s,r=this
if(a instanceof A.ap){t=a.a()
s=r.e
if(s==null)s=r.e=[]
B.a.k(s,r.a)
r.a=t
return 2}else{r.d=J.b5(a)
return 2}},
$iL:1}
A.ap.prototype={
gq(a){return new A.aG(this.a(),this.$ti.h("aG<1>"))}}
A.aA.prototype={
gq(a){var t=this,s=new A.aB(t,t.r,A.t(t).h("aB<1>"))
s.c=t.e
return s},
gm(a){return this.a},
ap(a,b){var t
if((b&1073741823)===b){t=this.c
if(t==null)return!1
return u.g.a(t[b])!=null}else return this.bn(b)},
bn(a){var t=this.d
if(t==null)return!1
return this.ag(t[this.ab(a)],a)>=0},
k(a,b){var t,s,r=this
A.t(r).c.a(b)
if(typeof b=="string"&&b!=="__proto__"){t=r.b
return r.aD(t==null?r.b=A.eo():t,b)}else if(typeof b=="number"&&(b&1073741823)===b){s=r.c
return r.aD(s==null?r.c=A.eo():s,b)}else return r.bk(b)},
bk(a){var t,s,r,q=this
A.t(q).c.a(a)
t=q.d
if(t==null)t=q.d=A.eo()
s=q.ab(a)
r=t[s]
if(r==null)t[s]=[q.ai(a)]
else{if(q.ag(r,a)>=0)return!1
r.push(q.ai(a))}return!0},
aY(a,b){var t=this
if(typeof b=="string"&&b!=="__proto__")return t.aN(t.b,b)
else if(typeof b=="number"&&(b&1073741823)===b)return t.aN(t.c,b)
else return t.by(b)},
by(a){var t,s,r,q,p=this,o=p.d
if(o==null)return!1
t=p.ab(a)
s=o[t]
r=p.ag(s,a)
if(r<0)return!1
q=s.splice(r,1)[0]
if(0===s.length)delete o[t]
p.aQ(q)
return!0},
aD(a,b){A.t(this).c.a(b)
if(u.g.a(a[b])!=null)return!1
a[b]=this.ai(b)
return!0},
aN(a,b){var t
if(a==null)return!1
t=u.g.a(a[b])
if(t==null)return!1
this.aQ(t)
delete a[b]
return!0},
aJ(){this.r=this.r+1&1073741823},
ai(a){var t,s=this,r=new A.cC(A.t(s).c.a(a))
if(s.e==null)s.e=s.f=r
else{t=s.f
t.toString
r.c=t
s.f=t.b=r}++s.a
s.aJ()
return r},
aQ(a){var t=this,s=a.c,r=a.b
if(s==null)t.e=r
else s.b=r
if(r==null)t.f=s
else r.c=s;--t.a
t.aJ()},
ab(a){return J.U(a)&1073741823},
ag(a,b){var t,s
if(a==null)return-1
t=a.length
for(s=0;s<t;++s)if(J.au(a[s].a,b))return s
return-1}}
A.cC.prototype={}
A.aB.prototype={
gp(){var t=this.d
return t==null?this.$ti.c.a(t):t},
n(){var t=this,s=t.c,r=t.a
if(t.b!==r.r)throw A.b(A.N(r))
else if(s==null){t.d=null
return!1}else{t.d=t.$ti.h("1?").a(s.a)
t.c=s.b
return!0}},
$iL:1}
A.de.prototype={
$2(a,b){this.a.l(0,this.b.a(a),this.c.a(b))},
$S:10}
A.u.prototype={
gq(a){return new A.a6(a,a.length,A.E(a).h("a6<u.E>"))},
I(a,b){if(!(b>=0&&b<a.length))return A.a(a,b)
return a[b]},
gF(a){return a.length===0},
gaU(a){return a.length!==0},
bQ(a,b){var t,s,r
A.E(a).h("p(u.E)").a(b)
t=a.length
for(s=t,r=0;r<t;++r){if(!(r<s))return A.a(a,r)
if(!b.$1(a[r]))return!1
s=a.length
if(t!==s)throw A.b(A.N(a))}return!0},
O(a,b){var t,s,r
A.E(a).h("p(u.E)").a(b)
t=a.length
for(s=t,r=0;r<t;++r){if(!(r<s))return A.a(a,r)
if(b.$1(a[r]))return!0
s=a.length
if(t!==s)throw A.b(A.N(a))}return!1},
aV(a,b,c){var t=A.E(a)
return new A.a9(a,t.B(c).h("1(u.E)").a(b),t.h("@<u.E>").B(c).h("a9<1,2>"))},
a2(a,b,c,d){var t,s,r,q
d.a(b)
A.E(a).B(d).h("1(1,u.E)").a(c)
t=a.length
for(s=t,r=b,q=0;q<t;++q){if(!(q<s))return A.a(a,q)
r=c.$2(r,a[q])
s=a.length
if(t!==s)throw A.b(A.N(a))}return r},
aZ(a,b){return A.ct(a,0,A.dU(b,"count",u.S),A.E(a).h("u.E"))},
k(a,b){var t
A.E(a).h("u.E").a(b)
t=a.length
this.sm(a,t+1)
if(!(t<a.length))return A.a(a,t)
a[t]=b},
T(a,b,c,d){var t,s
A.E(a).h("u.E?").a(d)
t=a.length
A.el(b,c,t)
for(s=b;s<c;++s){if(!(s<t))return A.a(a,s)
a[s]=d}},
az(a,b,c,d,e){var t,s,r,q,p,o
A.E(a).h("e<u.E>").a(d)
t=a.length
A.el(b,c,t)
s=c-b
if(s===0)return
A.dn(e,"skipCount")
r=d.length
if(e+s>r)throw A.b(A.am("Too few elements"))
if(e<b)for(q=s-1;q>=0;--q){p=b+q
o=e+q
if(!(o<r))return A.a(d,o)
o=d[o]
if(!(p<t))return A.a(a,p)
a[p]=o}else for(q=0;q<s;++q){p=b+q
o=e+q
if(!(o<r))return A.a(d,o)
o=d[o]
if(!(p<t))return A.a(a,p)
a[p]=o}},
a7(a,b,c,d){return this.az(a,b,c,d,0)},
H(a,b,c){A.E(a).h("e<u.E>").a(c)
this.a7(a,b,b+c.length,c)},
i(a){return A.eh(a,"[","]")}}
A.S.prototype={
J(a,b){var t,s,r,q=A.t(this)
q.h("~(S.K,S.V)").a(b)
for(t=this.gW(),t=t.gq(t),q=q.h("S.V");t.n();){s=t.gp()
r=this.j(0,s)
b.$2(s,r==null?q.a(r):r)}},
gm(a){var t=this.gW()
return t.gm(t)},
gF(a){var t=this.gW()
return t.gF(t)},
i(a){return A.dh(this)},
$iR:1}
A.di.prototype={
$2(a,b){var t,s=this.a
if(!s.a)this.b.a+=", "
s.a=!1
s=this.b
t=A.j(a)
s.a=(s.a+=t)+": "
t=A.j(b)
s.a+=t},
$S:4}
A.bT.prototype={}
A.aU.prototype={
j(a,b){return this.a.j(0,b)},
J(a,b){this.a.J(0,this.$ti.h("~(1,2)").a(b))},
gF(a){return this.a.a===0},
gm(a){return this.a.a},
i(a){return A.dh(this.a)},
$iR:1}
A.bF.prototype={}
A.al.prototype={
M(a,b){var t
for(t=J.b5(A.t(this).h("e<1>").a(b));t.n();)this.k(0,t.gp())},
c5(a){var t,s,r
for(t=A.f5(a,a.r,A.t(a).c),s=t.$ti.c;t.n();){r=t.d
this.aY(0,r==null?s.a(r):r)}},
i(a){return A.eh(this,"{","}")},
$ie:1,
$iak:1}
A.bO.prototype={}
A.b_.prototype={}
A.cA.prototype={
j(a,b){var t,s=this.b
if(s==null)return this.c.j(0,b)
else if(typeof b!="string")return null
else{t=s[b]
return typeof t=="undefined"?this.bx(b):t}},
gm(a){return this.b==null?this.c.a:this.a0().length},
gF(a){return this.gm(0)===0},
gW(){if(this.b==null){var t=this.c
return new A.P(t,A.t(t).h("P<1>"))}return new A.cB(this)},
J(a,b){var t,s,r,q,p=this
u.cQ.a(b)
if(p.b==null)return p.c.J(0,b)
t=p.a0()
for(s=0;s<t.length;++s){r=t[s]
q=p.b[r]
if(typeof q=="undefined"){q=A.dP(p.a[r])
p.b[r]=q}b.$2(r,q)
if(t!==p.c)throw A.b(A.N(p))}},
a0(){var t=u.aL.a(this.c)
if(t==null)t=this.c=A.d(Object.keys(this.a),u.s)
return t},
bx(a){var t
if(!Object.prototype.hasOwnProperty.call(this.a,a))return null
t=A.dP(this.a[a])
return this.b[a]=t}}
A.cB.prototype={
gm(a){return this.a.gm(0)},
I(a,b){var t=this.a
if(t.b==null)t=t.gW().I(0,b)
else{t=t.a0()
if(!(b>=0&&b<t.length))return A.a(t,b)
t=t[b]}return t},
gq(a){var t=this.a
if(t.b==null){t=t.gW()
t=t.gq(t)}else{t=t.a0()
t=new J.av(t,t.length,A.A(t).h("av<1>"))}return t}}
A.c1.prototype={}
A.c3.prototype={}
A.bn.prototype={
i(a){var t=A.c6(this.a)
return(this.b!=null?"Converting object to an encodable object failed:":"Converting object did not return an encodable object:")+" "+t}}
A.ck.prototype={
i(a){return"Cyclic error in JSON stringify"}}
A.da.prototype={
bJ(a,b){var t=A.i9(a,this.gbK().a)
return t},
a_(a,b){var t=A.hm(a,this.gbN().b,null)
return t},
gbN(){return B.Z},
gbK(){return B.Y}}
A.dc.prototype={}
A.db.prototype={}
A.dz.prototype={
b0(a){var t,s,r,q,p,o,n=a.length
for(t=this.c,s=0,r=0;r<n;++r){q=a.charCodeAt(r)
if(q>92){if(q>=55296){p=q&64512
if(p===55296){o=r+1
o=!(o<n&&(a.charCodeAt(o)&64512)===56320)}else o=!1
if(!o)if(p===56320){p=r-1
p=!(p>=0&&(a.charCodeAt(p)&64512)===55296)}else p=!1
else p=!0
if(p){if(r>s)t.a+=B.h.X(a,s,r)
s=r+1
p=A.D(92)
t.a+=p
p=A.D(117)
t.a+=p
p=A.D(100)
t.a+=p
p=q>>>8&15
p=A.D(p<10?48+p:87+p)
t.a+=p
p=q>>>4&15
p=A.D(p<10?48+p:87+p)
t.a+=p
p=q&15
p=A.D(p<10?48+p:87+p)
t.a+=p}}continue}if(q<32){if(r>s)t.a+=B.h.X(a,s,r)
s=r+1
p=A.D(92)
t.a+=p
switch(q){case 8:p=A.D(98)
t.a+=p
break
case 9:p=A.D(116)
t.a+=p
break
case 10:p=A.D(110)
t.a+=p
break
case 12:p=A.D(102)
t.a+=p
break
case 13:p=A.D(114)
t.a+=p
break
default:p=A.D(117)
t.a+=p
p=A.D(48)
t.a=(t.a+=p)+p
p=q>>>4&15
p=A.D(p<10?48+p:87+p)
t.a+=p
p=q&15
p=A.D(p<10?48+p:87+p)
t.a+=p
break}}else if(q===34||q===92){if(r>s)t.a+=B.h.X(a,s,r)
s=r+1
p=A.D(92)
t.a+=p
p=A.D(q)
t.a+=p}}if(s===0)t.a+=a
else if(s<n)t.a+=B.h.X(a,s,n)},
a9(a){var t,s,r,q
for(t=this.a,s=t.length,r=0;r<s;++r){q=t[r]
if(a==null?q==null:a===q)throw A.b(new A.ck(a,null))}B.a.k(t,a)},
a5(a){var t,s,r,q,p=this
if(p.b_(a))return
p.a9(a)
try{t=p.b.$1(a)
if(!p.b_(t)){r=A.eT(a,null,p.gaL())
throw A.b(r)}r=p.a
if(0>=r.length)return A.a(r,-1)
r.pop()}catch(q){s=A.eD(q)
r=A.eT(a,s,p.gaL())
throw A.b(r)}},
b_(a){var t,s,r=this
if(typeof a=="number"){if(!isFinite(a))return!1
r.c.a+=B.m.i(a)
return!0}else if(a===!0){r.c.a+="true"
return!0}else if(a===!1){r.c.a+="false"
return!0}else if(a==null){r.c.a+="null"
return!0}else if(typeof a=="string"){t=r.c
t.a+='"'
r.b0(a)
t.a+='"'
return!0}else if(u.j.b(a)){r.a9(a)
r.ca(a)
t=r.a
if(0>=t.length)return A.a(t,-1)
t.pop()
return!0}else if(u.f.b(a)){r.a9(a)
s=r.cb(a)
t=r.a
if(0>=t.length)return A.a(t,-1)
t.pop()
return s}else return!1},
ca(a){var t,s=this.c
s.a+="["
if(J.fU(a)){if(0>=a.length)return A.a(a,0)
this.a5(a[0])
for(t=1;t<a.length;++t){s.a+=","
this.a5(a[t])}}s.a+="]"},
cb(a){var t,s,r,q,p,o,n=this,m={}
if(a.gF(a)){n.c.a+="{}"
return!0}t=a.gm(a)*2
s=A.a7(t,null,!1,u.X)
r=m.a=0
m.b=!0
a.J(0,new A.dA(m,s))
if(!m.b)return!1
q=n.c
q.a+="{"
for(p='"';r<t;r+=2,p=',"'){q.a+=p
n.b0(A.ar(s[r]))
q.a+='":'
o=r+1
if(!(o<t))return A.a(s,o)
n.a5(s[o])}q.a+="}"
return!0}}
A.dA.prototype={
$2(a,b){var t,s
if(typeof a!="string")this.a.b=!1
t=this.b
s=this.a
B.a.l(t,s.a++,a)
B.a.l(t,s.a++,b)},
$S:4}
A.dy.prototype={
gaL(){var t=this.c.a
return t.charCodeAt(0)==0?t:t}}
A.c5.prototype={
N(a,b){if(b==null)return!1
return b instanceof A.c5&&this.a===b.a},
gu(a){return B.f.gu(this.a)},
i(a){var t,s,r,q,p,o=this.a,n=B.f.am(o,36e8),m=o%36e8
if(o<0){n=0-n
o=0-m
t="-"}else{o=m
t=""}s=B.f.am(o,6e7)
o%=6e7
r=s<10?"0":""
q=B.f.am(o,1e6)
p=q<10?"0":""
return t+n+":"+r+s+":"+p+q+"."+B.h.c_(B.f.i(o%1e6),6,"0")}}
A.dv.prototype={
i(a){return this.ad()}}
A.q.prototype={}
A.bY.prototype={
i(a){var t=this.a
if(t!=null)return"Assertion failed: "+A.c6(t)
return"Assertion failed"}}
A.bD.prototype={}
A.a2.prototype={
gaf(){return"Invalid argument"+(!this.a?"(s)":"")},
gae(){return""},
i(a){var t=this,s=t.c,r=s==null?"":" ("+s+")",q=t.d,p=q==null?"":": "+A.j(q),o=t.gaf()+r+p
if(!t.a)return o
return o+t.gae()+": "+A.c6(t.gar())},
gar(){return this.b}}
A.by.prototype={
gar(){return A.fj(this.b)},
gaf(){return"RangeError"},
gae(){var t,s=this.e,r=this.f
if(s==null)t=r!=null?": Not less than or equal to "+A.j(r):""
else if(r==null)t=": Not greater than or equal to "+A.j(s)
else if(r>s)t=": Not in inclusive range "+A.j(s)+".."+A.j(r)
else t=r<s?": Valid value range is empty":": Only valid value is "+A.j(s)
return t}}
A.bh.prototype={
gar(){return A.x(this.b)},
gaf(){return"RangeError"},
gae(){if(A.x(this.b)<0)return": index must not be negative"
var t=this.f
if(t===0)return": no indices are valid"
return": index should be less than "+t},
gm(a){return this.f}}
A.bG.prototype={
i(a){return"Unsupported operation: "+this.a}}
A.cv.prototype={
i(a){return"UnimplementedError: "+this.a}}
A.bB.prototype={
i(a){return"Bad state: "+this.a}}
A.c2.prototype={
i(a){var t=this.a
if(t==null)return"Concurrent modification during iteration."
return"Concurrent modification during iteration: "+A.c6(t)+"."}}
A.cm.prototype={
i(a){return"Out of Memory"},
$iq:1}
A.bA.prototype={
i(a){return"Stack Overflow"},
$iq:1}
A.dw.prototype={
i(a){return"Exception: "+this.a}}
A.c8.prototype={
i(a){var t=this.a,s=""!==t?"FormatException: "+t:"FormatException"
return s}}
A.e.prototype={
c4(a,b){var t,s
A.t(this).h("e.E(e.E,e.E)").a(b)
t=this.gq(this)
if(!t.n())throw A.b(A.d8())
s=t.gp()
while(t.n())s=b.$2(s,t.gp())
return s},
gm(a){var t,s=this.gq(this)
for(t=0;s.n();)++t
return t},
I(a,b){var t,s
A.dn(b,"index")
t=this.gq(this)
for(s=b;t.n();){if(s===0)return t.gp();--s}throw A.b(A.ef(b,b-s,this,"index"))},
i(a){return A.h7(this,"(",")")}}
A.a8.prototype={
i(a){return"MapEntry("+A.j(this.a)+": "+A.j(this.b)+")"}}
A.bw.prototype={
gu(a){return A.r.prototype.gu.call(this,0)},
i(a){return"null"}}
A.r.prototype={$ir:1,
N(a,b){return this===b},
gu(a){return A.co(this)},
i(a){return"Instance of '"+A.cp(this)+"'"},
gL(a){return A.iu(this)},
toString(){return this.i(this)}}
A.dr.prototype={
gbM(){var t,s=this.b
if(s==null)s=$.dm.$0()
t=s-this.a
if($.eF()===1e6)return t
return t*1000}}
A.aW.prototype={
gm(a){return this.a.length},
i(a){var t=this.a
return t.charCodeAt(0)==0?t:t},
$ihj:1}
A.v.prototype={
aa(a){var t
if(typeof a=="number"){t=this.b.length
if(t===0)t=$.ag()
else t=new Float64Array(t)
return new A.v(a,t)}if(!(a instanceof A.v)||a.b.length!==this.b.length)throw A.b(A.l("Dual operands must have the same local dimension."))
return a},
A(a,b){var t,s,r,q,p,o,n,m,l=this.aa(b),k=this.b,j=k.length
if(j===0)t=$.ag()
else t=new Float64Array(j)
for(s=t.length,r=l.b,q=r.length,p=t.$flags|0,o=0;o<s;++o){if(!(o<j))return A.a(k,o)
n=k[o]
if(!(o<q))return A.a(r,o)
m=r[o]
p&2&&A.n(t)
t[o]=n+m}return new A.v(this.a+l.a,t)},
V(a,b){var t,s,r,q,p,o,n,m,l=this.aa(b),k=this.b,j=k.length
if(j===0)t=$.ag()
else t=new Float64Array(j)
for(s=t.length,r=l.b,q=r.length,p=t.$flags|0,o=0;o<s;++o){if(!(o<j))return A.a(k,o)
n=k[o]
if(!(o<q))return A.a(r,o)
m=r[o]
p&2&&A.n(t)
t[o]=n-m}return new A.v(this.a-l.a,t)},
t(a,b){var t,s,r,q,p,o,n,m,l,k,j=this.aa(b),i=this.b,h=i.length
if(h===0)t=$.ag()
else t=new Float64Array(h)
for(s=t.length,r=j.a,q=this.a,p=j.b,o=p.length,n=t.$flags|0,m=0;m<s;++m){if(!(m<h))return A.a(i,m)
l=i[m]
if(!(m<o))return A.a(p,m)
k=p[m]
n&2&&A.n(t)
t[m]=l*r+q*k}return new A.v(q*r,t)},
i(a){return"Dual("+A.j(this.a)+", "+A.j(this.b)+")"}}
A.dq.prototype={
bf(a,b,c,d,e){var t,s,r,q,p=this,o=p.a,n=!0,m=p.c,l=m.length
if(l===o+1){t=p.e.length
if(p.d.length===t){if(0>=l)return A.a(m,0)
if(m[0]===0){if(l===0)A.W(A.d8())
n=l-1
if(!(n>=0))return A.a(m,n)
t=m[n]!==t
n=t}}}if(n)throw A.b(A.l("Invalid sparse Jacobian dimensions."))
for(n=p.c,m=n.length,s=0;s<o;){if(!(s<m))return A.a(n,s)
l=n[s];++s
if(!(s<m))return A.a(n,s)
if(l>n[s])throw A.b(A.l("Sparse row offsets must be nondecreasing."))}for(o=p.d,n=o.length,m=p.b,r=0;r<n;++r){q=o[r]
if(q<0||q>=m)throw A.b(A.l("Sparse Jacobian column out of range."))}},
U(a,b){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e=this
for(t=e.a,s=b.$flags|0,r=e.c,q=r.length,p=e.e,o=p.length,n=e.d,m=n.length,l=a.length,k=0;k<t;k=i){if(!(k<q))return A.a(r,k)
j=r[k]
i=k+1
if(!(i<q))return A.a(r,i)
h=0
for(;j<r[i];++j){if(!(j>=0&&j<o))return A.a(p,j)
g=p[j]
if(!(j<m))return A.a(n,j)
f=n[j]
if(!(f>=0&&f<l))return A.a(a,f)
h+=g*a[f]}s&2&&A.n(b)
if(!(k<b.length))return A.a(b,k)
b[k]=h}},
P(a,b){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c=this
B.b.T(b,0,c.b,0)
for(t=c.a,s=c.c,r=s.length,q=c.d,p=q.length,o=b.length,n=c.e,m=n.length,l=a.length,k=b.$flags|0,j=0;j<t;j=h){if(!(j<r))return A.a(s,j)
i=s[j]
h=j+1
if(!(h<r))return A.a(s,h)
for(;i<s[h];++i){if(!(i>=0&&i<p))return A.a(q,i)
g=q[i]
if(!(g>=0&&g<o))return A.a(b,g)
f=b[g]
if(!(i<m))return A.a(n,i)
e=n[i]
if(!(j<l))return A.a(a,j)
d=a[j]
k&2&&A.n(b)
b[g]=f+e*d}}},
aW(a){var t,s,r,q,p,o,n,m,l,k
B.b.T(a,0,this.b,0)
for(t=this.e,s=t.length,r=this.d,q=r.length,p=a.length,o=a.$flags|0,n=0;n<s;++n){if(!(n<q))return A.a(r,n)
m=r[n]
if(!(m>=0&&m<p))return A.a(a,m)
l=a[m]
k=t[n]
o&2&&A.n(a)
a[m]=l+k*k}},
c6(){var t,s,r,q,p,o,n,m,l,k,j,i,h,g=this,f=g.a,e=g.b,d=f*e,c=new Float64Array(d)
for(t=g.c,s=t.length,r=g.d,q=r.length,p=g.e,o=p.length,n=0;n<f;n=l){if(!(n<s))return A.a(t,n)
m=t[n]
l=n+1
if(!(l<s))return A.a(t,l)
k=n*e
for(;m<t[l];++m){if(!(m>=0&&m<q))return A.a(r,m)
j=k+r[m]
if(!(j>=0&&j<d))return A.a(c,j)
i=c[j]
if(!(m<o))return A.a(p,m)
h=p[m]
if(!(j<d))return A.a(c,j)
c[j]=i+h}}return c}}
A.ah.prototype={
ad(){return"GeometryLinearStatus."+this.b}}
A.K.prototype={}
A.c4.prototype={
aA(a8,a9,b0,b1,b2,b3,b4){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7
u.F.a(b4)
t=a8.b
s=a8.a
r=s+t
q=r*t
p=new Float64Array(q)
o=new Float64Array(r)
for(n=a8.c,m=n.length,l=a8.d,k=l.length,j=a8.e,i=j.length,h=a9.length,g=0;g<s;g=d){if(!(g<h))return A.a(a9,g)
f=a9[g]
if(!(g<r))return A.a(o,g)
o[g]=-f
if(!(g<m))return A.a(n,g)
e=n[g]
d=g+1
if(!(d<m))return A.a(n,d)
f=g*t
for(;e<n[d];++e){if(!(e>=0&&e<k))return A.a(l,e)
c=f+l[e]
if(!(c>=0&&c<q))return A.a(p,c)
b=p[c]
if(!(e<i))return A.a(j,e)
a=j[e]
if(!(c<q))return A.a(p,c)
p[c]=b+a}}for(n=b1.length,a0=0;a0<t;++a0){m=(s+a0)*t+a0
if(!(a0<n))return A.a(b1,a0)
l=Math.sqrt(b0*b1[a0])
if(!(m<q))return A.a(p,m)
p[m]=l}a1=A.es(p,r,t,o,1e-14,b4,b2)
if(a1.c)return new A.K(B.k,new Float64Array(t),a1.a)
if(a1.e)return new A.K(B.j,new Float64Array(t),a1.a)
if(!a1.d||a1.a<t)return new A.K(B.e,new Float64Array(t),a1.a)
a2=new Float64Array(t)
for(a3=t-1;a3>=0;--a3){if(!(a3<r))return A.a(o,a3)
a4=o[a3]
for(a5=a3+1,s=a3*t;a5<t;++a5){n=s+a5
if(!(n>=0&&n<q))return A.a(p,n)
a4-=p[n]*a2[a5]}s+=a3
if(!(s>=0&&s<q))return A.a(p,s)
s=p[s]
if(!(a3<t))return A.a(a2,a3)
a2[a3]=a4/s}a6=new Float64Array(t)
for(s=a1.b,q=s.length,a3=0;a3<t;++a3){if(!(a3<q))return A.a(s,a3)
n=s[a3]
m=a2[a3]
if(!(n>=0&&n<t))return A.a(a6,n)
a6[n]=m}a7=A.ev(a8,a9,b1,b0,a6)
return new A.K(isFinite(a7)&&a7<=Math.max(b3,1e-10)?B.d:B.e,a6,t)},
$ic9:1}
A.cr.prototype={
aA(a4,a5,a6,a7,a8,a9,b0){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3
u.F.a(b0)
t=a4.b
s=new Float64Array(t)
r=new Float64Array(t)
a4.P(a5,r)
for(q=0;q<t;++q){p=r[q]
if(!(q<t))return A.a(r,q)
r[q]=-p}o=A.M(r)
if(!isFinite(o))return new A.K(B.e,s,0)
if(o===0)return new A.K(B.d,s,0)
n=new Float64Array(t)
a4.aW(n)
m=new Float64Array(t)
l=new Float64Array(t)
k=new Float64Array(t)
p=a4.a
j=new Float64Array(p)
for(i=a7.length,q=0;q<t;++q){h=n[q]
if(!(q<i))return A.a(a7,q)
g=a7[q]
if(!(q<t))return A.a(n,q)
n[q]=h+a6*g
h=n[q]
if(!isFinite(h)||h<=0)return new A.K(B.e,s,0)
g=r[q]
if(!(q<t))return A.a(m,q)
m[q]=g/h
h=m[q]
if(!(q<t))return A.a(l,q)
l[q]=h}f=A.a1(r,m)
for(h=a5.length,e=0;e<a8;++e){g=b0.$0()
if(g==null?!1:g)return new A.K(B.k,s,e)
a4.U(l,j)
a4.P(j,k)
for(q=0;q<t;++q){g=k[q]
if(!(q<i))return A.a(a7,q)
d=a7[q]
c=l[q]
if(!(q<t))return A.a(k,q)
k[q]=g+a6*d*c}b=A.a1(l,k)
if(!isFinite(b)||b<=0||!isFinite(f))return new A.K(B.e,s,e)
a=f/b
for(q=0;q<t;++q){g=s[q]
d=l[q]
if(!(q<t))return A.a(s,q)
s[q]=g+a*d
d=r[q]
g=k[q]
if(!(q<t))return A.a(r,q)
r[q]=d-a*g}a0=A.M(r)/o
if(!isFinite(a0))return new A.K(B.e,s,e+1)
if(a0<=a9){if(A.ev(a4,a5,a7,a6,s)<=a9)return new A.K(B.d,s,e+1)
a4.U(s,j)
for(a1=0;a1<p;++a1){g=j[a1]
if(!(a1<h))return A.a(a5,a1)
d=a5[a1]
if(!(a1<p))return A.a(j,a1)
j[a1]=g+d}a4.P(j,r)
for(q=0;q<t;++q){g=r[q]
if(!(q<i))return A.a(a7,q)
d=a7[q]
c=s[q]
if(!(q<t))return A.a(r,q)
r[q]=-g-a6*d*c
c=r[q]
d=n[q]
if(!(q<t))return A.a(m,q)
m[q]=c/d
d=m[q]
if(!(q<t))return A.a(l,q)
l[q]=d}f=A.a1(r,m)
continue}for(q=0;q<t;++q){g=r[q]
d=n[q]
if(!(q<t))return A.a(m,q)
m[q]=g/d}a2=A.a1(r,m)
a3=a2/f
for(q=0;q<t;++q){g=m[q]
d=l[q]
if(!(q<t))return A.a(l,q)
l[q]=g+a3*d}f=a2}return new A.K(A.ev(a4,a5,a7,a6,s)<=a9?B.d:B.j,s,e)},
$ic9:1}
A.bX.prototype={$ic9:1}
A.d2.prototype={}
A.ax.prototype={}
A.e4.prototype={
$4(a,b,c,d){var t,s,r=this,q=new Float64Array(r.a)
r.b.U(a,q)
t=r.c
s=t===0?A.M(q):A.M(q)/t
if(c===B.d)t=!isFinite(s)||s>Math.max(1e-12,r.d*10)
else t=!1
return new A.ax(t?B.e:c,a)},
$3(a,b,c){return this.$4(a,b,c,null)},
$S:11}
A.e5.prototype={
$1(a){var t,s,r,q,p,o,n,m,l,k,j,i,h=this,g=h.a,f=g.length
if(!(a>=0&&a<f))return A.a(g,a)
t=g[a]
for(s=a+1,r=h.b,q=h.c,p=h.d,o=q.length,n=s,m=t,l=1;n<r;++n){k=n*p+a
if(!(k>=0&&k<o))return A.a(q,k)
j=q[k]
l+=j*j
if(!(n<f))return A.a(g,n)
m+=j*g[n]}m*=2/l
g.$flags&2&&A.n(g)
g[a]=t-m
for(;s<r;++s){if(!(s<f))return A.a(g,s)
k=g[s]
i=s*p+a
if(!(i>=0&&i<o))return A.a(q,i)
g[s]=k-q[i]*m}},
$S:12}
A.bN.prototype={}
A.dT.prototype={
$3$cancelled$finite$iterationLimit(a,b,c){var t=this.a
return new A.bN(t.a,this.b,a,b,c,t.d,t.c,t.b)},
$0(){return this.$3$cancelled$finite$iterationLimit(!1,!0,!1)},
$1$cancelled(a){return this.$3$cancelled$finite$iterationLimit(a,!0,!1)},
$1$iterationLimit(a){return this.$3$cancelled$finite$iterationLimit(!1,!0,a)},
$1$finite(a){return this.$3$cancelled$finite$iterationLimit(!1,a,!1)},
$S:13}
A.dS.prototype={
$2(a,b){var t,s,r,q,p,o,n,m,l,k,j=this,i=j.a;++i.d
for(t=j.b,s=j.c,r=j.d,q=s.length,p=a,o=0,n=1;p<t;++p){++i.c
m=p*r+b
if(!(m<q))return A.a(s,m)
l=Math.abs(s[m])
if(!isFinite(l))return l
if(l===0)continue
if(o<l){k=o/l
n=1+n*k*k
o=l}else{k=l/o
n+=k*k}}return o===0?0:o*Math.sqrt(n)},
$S:14}
A.ay.prototype={
gaT(a){return isFinite(this.a)&&isFinite(this.b)&&isFinite(this.c)},
gm(a){return A.M(A.d([this.a,this.b,this.c],u.n))},
av(){var t,s,r,q,p=this,o=p.a,n=p.b,m=p.c,l=Math.max(Math.abs(o),Math.max(Math.abs(n),Math.abs(m)))
if(!p.gaT(0)||l===0)throw A.b(A.l("A direction must be finite and nonzero."))
t=o/l
s=n/l
r=m/l
q=Math.sqrt(t*t+s*s+r*r)
return new A.ay(t/q,s/q,r/q)},
i(a){return"Vec3("+A.j(this.a)+", "+A.j(this.b)+", "+A.j(this.c)+")"}}
A.bf.prototype={}
A.d5.prototype={}
A.bc.prototype={}
A.be.prototype={}
A.cQ.prototype={
c3(a,b,c){if(!b.gaT(0))throw A.b(A.l("A point must be finite."))
this.bu(A.ee(c,a,null,null,A.d([b.a,b.b,b.c],u.n)))
return new A.bf(a)},
bL(a,b,c,d){return this.Y(a,A.d([b.a,c.a,d.a],u.s),1,new A.cS(),1e-7)},
bO(a,b,c){return this.Y(a,A.d([b.a.a,b.b.a,c.a.a,c.b.a],u.s),1,new A.cT(),1e-7)},
aw(a,b,c){return this.Y(a,A.d([b.a,c.a.a],u.s),1,new A.cW(c),1e-7)},
c0(a,b,c){return this.Y(a,A.d([b.a.a,b.b.a,c.a.a,c.b.a],u.s),3,new A.cU(),1e-9/Math.sqrt(3))},
c1(a,b,c){return this.Y(a,A.d([b.a.a,b.b.a,c.a.a,c.b.a],u.s),1,new A.cV(),1e-9)},
bI(a){var t,s,r,q,p,o=this.d,n=a.a
if(o.D(n))throw A.b(A.l("Duplicate geometric constraint "+n+"."))
for(t=a.b,s=t.length,r=this.c,q=0;q<s;++q){p=t[q]
if(!r.D(p))throw A.b(A.l("Unknown parameter "+p+"."))}o.l(0,n,a)},
bu(a){var t=this.c,s=a.a
if(t.D(s))throw A.b(A.l("Duplicate geometric parameter "+s+"."))
t.l(0,s,a)},
Y(a,b,c,d,e){var t,s,r,q
u.a.a(b)
u.ab.a(d)
t=A.dg(b,A.A(b).c)
s=A.ek(t,A.t(t).c)
t=A.d([],u.t)
for(r=b.length,q=0;q<b.length;b.length===r||(0,A.i)(b),++q)t.push(B.a.bS(s,b[q]))
this.bI(A.hk(new A.cR(d,t),a,s,c,1,null,e,null))}}
A.cS.prototype={
$1(a){var t,s
u.V.a(a)
if(2>=a.length)return A.a(a,2)
t=a[2]
if(0>=t.length)return A.a(t,0)
if(t[0].a<0)throw A.b(A.am("Distance is negative."))
t=A.ed(A.aI(a[0],a[1]))
if(2>=a.length)return A.a(a,2)
s=a[2]
if(0>=s.length)return A.a(s,0)
return A.d([t.V(0,s[0])],u.W)},
$S:1}
A.cT.prototype={
$1(a){var t
u.V.a(a)
if(1>=a.length)return A.a(a,1)
t=A.ed(A.aI(a[1],a[0]))
if(3>=a.length)return A.a(a,3)
return A.d([t.V(0,A.ed(A.aI(a[3],a[2])))],u.W)},
$S:1}
A.cW.prototype={
$1(a){var t,s,r
u.V.a(a)
t=a.length
if(0>=t)return A.a(a,0)
s=a[0]
if(1>=t)return A.a(a,1)
r=A.aI(s,a[1])
s=this.a.b
if(0>=r.length)return A.a(r,0)
t=r[0].t(0,s.a)
if(1>=r.length)return A.a(r,1)
t=t.A(0,r[1].t(0,s.b))
if(2>=r.length)return A.a(r,2)
return A.d([t.A(0,r[2].t(0,s.c))],u.W)},
$S:1}
A.cU.prototype={
$1(a){var t,s,r,q,p
u.V.a(a)
if(1>=a.length)return A.a(a,1)
t=A.cP(A.aI(a[1],a[0]))
if(3>=a.length)return A.a(a,3)
s=A.cP(A.aI(a[3],a[2]))
if(1>=t.length)return A.a(t,1)
r=t[1]
if(2>=s.length)return A.a(s,2)
r=r.t(0,s[2])
if(2>=t.length)return A.a(t,2)
q=t[2]
if(1>=s.length)return A.a(s,1)
q=r.V(0,q.t(0,s[1]))
if(2>=t.length)return A.a(t,2)
r=t[2]
if(0>=s.length)return A.a(s,0)
r=r.t(0,s[0])
if(0>=t.length)return A.a(t,0)
p=t[0]
if(2>=s.length)return A.a(s,2)
p=r.V(0,p.t(0,s[2]))
if(0>=t.length)return A.a(t,0)
r=t[0]
if(1>=s.length)return A.a(s,1)
r=r.t(0,s[1])
if(1>=t.length)return A.a(t,1)
t=t[1]
if(0>=s.length)return A.a(s,0)
return A.d([q,p,r.V(0,t.t(0,s[0]))],u.W)},
$S:1}
A.cV.prototype={
$1(a){var t,s,r,q
u.V.a(a)
if(1>=a.length)return A.a(a,1)
t=A.cP(A.aI(a[1],a[0]))
if(3>=a.length)return A.a(a,3)
s=A.cP(A.aI(a[3],a[2]))
if(0>=t.length)return A.a(t,0)
r=t[0]
if(0>=s.length)return A.a(s,0)
r=r.t(0,s[0])
if(1>=t.length)return A.a(t,1)
q=t[1]
if(1>=s.length)return A.a(s,1)
q=r.A(0,q.t(0,s[1]))
if(2>=t.length)return A.a(t,2)
t=t[2]
if(2>=s.length)return A.a(s,2)
return A.d([q.A(0,t.t(0,s[2]))],u.W)},
$S:1}
A.cR.prototype={
$1(a){var t,s,r,q,p
u.V.a(a)
t=A.d([],u.h)
for(s=this.b,r=s.length,q=0;q<s.length;s.length===r||(0,A.i)(s),++q){p=s[q]
if(!(p>=0&&p<a.length))return A.a(a,p)
t.push(a[p])}return this.a.$1(t)},
$S:1}
A.ca.prototype={
a3(a){return a.length===this.a&&B.b.bQ(a,new A.cX())}}
A.cX.prototype={
$1(a){return isFinite(a)},
$S:0}
A.c7.prototype={
aX(a,b,c){var t,s,r,q,p,o,n
for(t=this.a,s=a.length,r=b.length,q=c.$flags|0,p=0;p<t;++p){if(!(p<s))return A.a(a,p)
o=a[p]
if(!(p<r))return A.a(b,p)
n=b[p]
q&2&&A.n(c)
if(!(p<c.length))return A.a(c,p)
c[p]=o+n}},
c2(a,b){var t,s,r,q,p=b.length
B.b.T(b,0,p,0)
for(t=this.a,s=b.$flags|0,r=0;r<t;++r){q=r*t+r
s&2&&A.n(b)
if(!(q<p))return A.a(b,q)
b[q]=1}}}
A.cb.prototype={
bb(a,b,c,d,e,f,g){var t,s,r,q,p,o,n,m=this,l=m.a,k=!0
if(l.length!==0){t=g.length
if(t!==0){s=m.r.a
if(s===t)if(s>0)if(m.d.length===t)if(m.e.length===t){k=m.f
k=k.length!==s||B.a.O(k,new A.cZ())}}}if(k)throw A.b(A.l("Invalid parameter block "+l+"."))
for(k=g.length,t=m.d,s=t.length,r=m.e,q=r.length,p=0;p<k;++p){if(!(p<s))return A.a(t,p)
o=t[p]
if(!isNaN(o)){if(!(p<q))return A.a(r,p)
n=r[p]
o=isNaN(n)||o>n}else o=!0
if(o)throw A.b(A.l("Invalid bounds for "+l+"."))}m.bH(g)},
bH(a){var t,s,r,q,p,o,n,m=this
u.o.a(a)
if(a.length!==m.b.length||!m.r.a3(new Float64Array(A.G(a))))throw A.b(A.l("Invalid coordinates for "+m.a+"."))
for(t=a.length,s=m.d,r=s.length,q=m.e,p=q.length,o=0;o<t;++o){n=a[o]
if(!(o<r))return A.a(s,o)
if(!(n<s[o])){if(!(o<p))return A.a(q,o)
n=n>q[o]}else n=!0
if(n)throw A.b(A.l("Coordinates for "+m.a+" lie outside their bounds."))}}}
A.cZ.prototype={
$1(a){A.ad(a)
return!isFinite(a)||a<=0},
$S:0}
A.bg.prototype={
bd(a,b,c,d,e,f,g,h){var t,s,r=this,q=r.a,p=!0
if(q.length!==0){t=r.c
if(t>0){s=r.b
if(A.dg(s,A.A(s).c).a===c.length){s=r.e
if(s.length===t){p=r.f
p=p.length!==t||B.a.O(s,new A.d3())||B.a.O(p,new A.d4())}}}}if(p)throw A.b(A.l("Invalid residual block "+q+"."))},
bP(a,b,c){return this.d.$3(a,b,c)}}
A.d3.prototype={
$1(a){A.ad(a)
return!isFinite(a)||a<=0},
$S:0}
A.d4.prototype={
$1(a){A.ad(a)
return!isFinite(a)||a<=0},
$S:0}
A.aX.prototype={}
A.du.prototype={
$3(a,b,c){A.fn(this.a,this.b,this.c,u.E.a(a),b,u.x.a(c),null,null)},
$S:15}
A.dR.prototype={
$2(a,b){return A.x(a)+u.q.a(b).length},
$S:16}
A.cY.prototype={}
A.cG.prototype={
ba(b2){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1=this
for(t=b1.a,s=t.length,r=b1.c,q=0;q<s;++q){if(r.D(t[q].a))throw A.b(A.l("Duplicate parameter "+t[q].a+"."))
r.l(0,t[q].a,q)}p=u.S
o=J.ch(s,p)
for(q=0;q<s;++q)o[q]=q
n=new A.cN(o)
m=A.d([],u.G)
for(l=b1.b,k=l.length,j=u.aU,i=u.bS,h=i.h("e.E"),g=b1.d,f=u.t,e=0;e<k;++e){d=l[e]
c=d.a
if(g.D(c))throw A.b(A.l("Duplicate constraint "+c+"."))
g.l(0,c,e)
b=A.d([],f)
for(c=d.b,a=c.length,a0=0;a0<a;++a0){a1=c[a0]
a2=r.j(0,a1)
if(a2==null)throw A.b(A.l("Unknown parameter "+a1+"."))
B.a.k(b,a2)}B.a.k(m,b)
a3=A.ek(new A.ac(b,j.a(new A.cH(b1)),i),h)
for(q=1;q<a3.length;++q){c=n.$1(a3[q])
if(0>=a3.length)return A.a(a3,0)
B.a.l(o,c,n.$1(a3[0]))}}r=u.aH
a4=A.F(p,r)
for(q=0;q<s;++q)if(!t[q].c)J.b4(a4.a4(n.$1(q),new A.cI()),q)
a5=A.F(p,r)
for(e=0;e<k;++e){if(!(e<m.length))return A.a(m,e)
t=m[e]
s=A.A(t)
a3=new A.ac(t,s.h("p(1)").a(new A.cJ(b1)),s.h("ac<1>"))
if(!a3.gq(0).n())a6=-1
else{a7=a3.gq(0)
if(!a7.n())A.W(A.d8())
a6=n.$1(a7.gp())}J.b4(a5.a4(a6,new A.cK()),e)}t=A.eW(p)
t.M(0,new A.P(a4,a4.$ti.h("P<1>")))
t.M(0,new A.P(a5,a5.$ti.h("P<1>")))
for(t=A.f5(t,t.r,A.t(t).c),s=b1.e,r=b1.f,l=u.d,k=b1.r,j=t.$ti.c;t.n();){i=t.d
if(i==null)i=j.a(i)
h=k.length
g=a4.j(0,i)
if(g==null)g=B.y
i=a5.j(0,i)
if(i==null)i=B.y
f=A.d([],l)
a8=new A.az(h,g,A.F(p,p),f)
a8.bg(h,b1,g,i,m)
B.a.k(k,a8)
for(i=g.length,a0=0;a0<g.length;g.length===i||(0,A.i)(g),++a0)s.a4(g[a0],new A.cL()).k(0,h)
for(i=f.length,a0=0;a0<f.length;f.length===i||(0,A.i)(f),++a0){a9=f[a0]
r.l(0,a9.a,h)
for(g=a9.b,c=g.length,b0=0;b0<g.length;g.length===c||(0,A.i)(g),++b0)s.a4(g[b0],new A.cM()).k(0,h)}}},
gbX(){return B.a.a2(this.r,0,new A.cO(),u.S)}}
A.cN.prototype={
$1(a){var t,s,r=this.a
for(;;){t=r.length
if(!(a>=0&&a<t))return A.a(r,a)
s=r[a]
if(!(s!==a))break
if(!(s>=0&&s<t))return A.a(r,s)
t=r[s]
if(!(a>=0&&a<r.length))return A.a(r,a)
r[a]=t
if(!(a<r.length))return A.a(r,a)
a=r[a]}return a},
$S:17}
A.cH.prototype={
$1(a){var t
A.x(a)
t=this.a.a
if(!(a>=0&&a<t.length))return A.a(t,a)
return!t[a].c},
$S:5}
A.cI.prototype={
$0(){return A.d([],u.t)},
$S:6}
A.cJ.prototype={
$1(a){var t
A.x(a)
t=this.a.a
if(!(a>=0&&a<t.length))return A.a(t,a)
return!t[a].c},
$S:5}
A.cK.prototype={
$0(){return A.d([],u.t)},
$S:6}
A.cL.prototype={
$0(){return A.df(u.S)},
$S:7}
A.cM.prototype={
$0(){return A.df(u.S)},
$S:7}
A.cO.prototype={
$2(a,b){var t
A.x(a)
t=u.J.a(b).w
t===$&&A.b3()
return a+t.length},
$S:18}
A.ai.prototype={
ad(){return"GeometrySolveStatus."+this.b}}
A.cd.prototype={}
A.bd.prototype={
bc(a,b,c,d){var t,s=!0
if(this.a.length!==0)if(c.length!==0)if(!B.a.O(c,new A.d_())){t=this.c
if(isFinite(t))if(t>0){s=this.d
s=s.length!==c.length||B.a.O(s,new A.d0())}}if(s)throw A.b(A.l("Invalid geometric preference target."))}}
A.d_.prototype={
$1(a){return!isFinite(A.ad(a))},
$S:0}
A.d0.prototype={
$1(a){A.ad(a)
return!isFinite(a)||a<=0},
$S:0}
A.cc.prototype={}
A.a_.prototype={
ad(){return"GeometryPreferenceStatus."+this.b}}
A.d1.prototype={}
A.aw.prototype={}
A.d6.prototype={
gbZ(){var t,s,r,q,p,o,n
for(t=this.e,s=t.length,r=0,q=0;q<s;++q){p=t[q]
o=p.f
n=o==null?null:p.d-o
if(n==null)return null
r+=n}return this.a===B.n?r:null}}
A.d7.prototype={
be(a,b){var t,s,r,q,p,o,n,m,l,k,j=this,i=A.d([],u.w)
for(t=j.a,s=t.a,r=s.length,q=0;q<r;++q)i.push(new Float64Array(A.G(s[q].b)))
j.b=u.E.a(i)
i=t.r
p=i.length
o=J.ch(p,u.S)
for(n=0;n<p;++n)o[n]=n
j.e.M(0,o)
s=A.d([],u.d7)
for(r=i.length,q=0;q<i.length;i.length===r||(0,A.i)(i),++q){m=i[q]
l=m.f
k=new Float64Array(l)
s.push(new A.bU(m,t,k,new Float64Array(l)))}u.ba.a(s)
j.d!==$&&A.eC()
j.d=s},
b3(a){var t,s,r,q=this.bj(B.T,B.B,null,null,null,u.r.a(a),B.L)
try{for(t=q.aB(),s=t.$ti,t=new A.aG(t.a(),s.h("aG<1>")),s=s.c;t.n();){r=t.b
if(r==null)s.a(r)}t=q.at
t.toString
return t}finally{this.x=!1}},
bj(a9,b0,b1,b2,b3,b4,b5){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8=this
u.r.a(b4)
if(a8.x)throw A.b(A.am("This session already has an active solve."))
t=a9.c
s=a9.d
r=a9.e
q=a9.f
p=a9.r
o=a9.w
n=a9.x
if(!isFinite(t)||t<=0||!isFinite(s)||s<=0||!isFinite(r)||r<0||!isFinite(q)||q<0||!isFinite(p)||p<=0)A.W(A.l("Invalid geometric solve options."))
m=b5.b
l=b5.e
k=b5.f
j=b5.r
i=b5.w
if(m<1||!isFinite(l)||l<=0||!isFinite(k)||k<=0||!isFinite(j)||j<=0||isNaN(i)||i<=0)A.W(A.l("Invalid geometric preference options."))
h=A.d([],u.br)
for(g=b4.length,f=a8.a,e=f.c,d=f.a,c=d.length,b=0;b<b4.length;b4.length===g||(0,A.i)(b4),++b){a=b4[b]
a0=A.eQ(a.d,a.a,a.b,a.c)
a1=a0.a
a2=e.j(0,a1)
if(a2!=null){if(a2>>>0!==a2||a2>=c)return A.a(d,a2)
a3=!d[a2].r.a3(new Float64Array(A.G(a0.b)))}else a3=!0
if(a3)throw A.b(A.l("Invalid preference for "+a1+"."))
B.a.k(h,new A.ao(a2,a0,new Float64Array(A.G(a0.b))))}for(g=h.length,e=a8.e,a1=f.e,b=0;b<h.length;h.length===g||(0,A.i)(h),++b){a3=h[b].a
if(!(a3<c))return A.a(d,a3)
if(!d[a3].c){a3=a1.j(0,a3)
e.M(0,a3==null?B.a2:a3)}}a4=a8.r
if(a4!=null)g=!(a4.r===p&&a4.w===o&&a4.x===n)
else g=!1
if(g){a5=f.r.length
a6=J.ch(a5,u.S)
for(a7=0;a7<a5;++a7)a6[a7]=a7
e.M(0,a6)}a8.x=!0
g=a8.w
f=A.d([],u.c)
d=u.S
c=a8.b
c===$&&A.b3()
c=A.dQ(c)
e=A.dg(e,d)
a1=new A.dr()
$.eF()
a3=$.dm.$0()
a1.a=a3
a1.b=null
return new A.cD(a8,new A.cd(a9.a,a9.b,t,s,r,q,p,o,n),b0,b1,b2,g,h,new A.cc(b5.a,m,b5.c,b5.d,l,k,j,i),c,e,a1,f,A.df(d))},
sbl(a){this.c=u.x.a(a)}}
A.aF.prototype={}
A.az.prototype={
bg(a5,a6,a7,a8,a9){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4=this
for(t=a4.b,s=t.length,r=a4.c,q=a6.a,p=q.length,o=0;o<t.length;t.length===s||(0,A.i)(t),++o){n=t[o]
r.l(0,n,a4.e)
m=a4.e
if(!(n>=0&&n<p))return A.a(q,n)
a4.e=m+q[n].r.a}t=u.t
l=A.d([0],t)
k=A.d([],t)
for(s=a8.length,m=a6.b,j=m.length,i=a4.d,o=0;o<a8.length;a8.length===s||(0,A.i)(a8),++o){h=a8[o]
if(!(h>=0&&h<a9.length))return A.a(a9,h)
g=a9[h]
f=A.d([],t)
e=A.d([],t)
d=A.d([],t)
for(c=g.length,b=0,a=0;a<g.length;g.length===c||(0,A.i)(g),++a){n=g[a]
a0=r.j(0,n)
a1=a0==null
B.a.k(e,a1?-1:f.length)
B.a.k(d,a1?-1:b)
if(!a1){if(!(n<p))return A.a(q,n)
b+=q[n].r.a
for(a2=0;a2<q[n].r.a;++a2)B.a.k(f,a0+a2)}}B.a.k(i,new A.aF(h,g,a4.f,e,d,b))
if(!(h<j))return A.a(m,h)
a3=0
for(;a3<m[h].c;++a3){B.a.M(k,f)
B.a.k(l,k.length);++a4.f}}t=new Int32Array(A.G(l))
a4.r!==$&&A.eC()
a4.r=t
t=new Int32Array(A.G(k))
a4.w!==$&&A.eC()
a4.w=t}}
A.bU.prototype={
gC(){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a=this,a0=a.e
if(a0===$){t=a.a
s=u.S
r=u.q
q=u.B
p=A.d([],q)
q=A.d([],q)
o=A.d([],u.w)
n=t.f
m=new Float64Array(n)
l=new Float64Array(n)
k=t.e
j=new Float64Array(k)
i=new Float64Array(k)
h=new Float64Array(k)
g=new Float64Array(n)
f=t.r
f===$&&A.b3()
e=t.w
e===$&&A.b3()
d=new Float64Array(e.length)
c=new A.dq(n,k,f,e,d)
c.bf(e,k,f,n,d)
b=new A.dO(c,m,l,j,i,h,g,A.F(s,r),A.F(s,r),A.F(s,r),p,q,o)
b.bh(t,a.b)
a.e!==$&&A.iK()
a.e=b
a0=b}return a0}}
A.dO.prototype={
bh(a3,a4){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2=this
for(t=a3.b,s=t.length,r=a2.y,q=a2.x,p=a4.a,o=p.length,n=a2.w,m=0;m<t.length;t.length===s||(0,A.i)(t),++m){l=t[m]
if(!(l>=0&&l<o))return A.a(p,l)
k=p[l].r.a
n.l(0,l,new Float64Array(k*k))
q.l(0,l,new Float64Array(k))
r.l(0,l,new Float64Array(k))}for(t=a3.d,s=t.length,r=a2.as,q=a4.b,n=q.length,k=a2.Q,j=u.w,i=a2.z,m=0;m<t.length;t.length===s||(0,A.i)(t),++m){h=t[m]
g=h.a
if(!(g>=0&&g<n))return A.a(q,g)
f=q[g]
e=A.d([],j)
for(d=h.b,c=d.length,b=0;b<d.length;d.length===c||(0,A.i)(d),++b){l=d[b]
if(!(l<o))return A.a(p,l)
a=p[l]
e.push(new Float64Array(a.r.a))}B.a.k(i,e)
e=A.d([],j)
for(c=d.length,a=f.c,a0=f instanceof A.aX,b=0;b<d.length;d.length===c||(0,A.i)(d),++b){l=d[b]
if(a0){if(!(l<o))return A.a(p,l)
a1=p[l].c}else a1=!1
if(a1)a1=0
else{if(!(l<o))return A.a(p,l)
a1=p[l].r.a*a}e.push(new Float64Array(a1))}B.a.k(k,e)
g=q[g]
B.a.k(r,new Float64Array(g.c))}}}
A.dC.prototype={}
A.ao.prototype={}
A.dB.prototype={}
A.cD.prototype={
v(){var t,s=this
if(s.a.w!==s.f)return s.ch=B.x
t=s.ch
if(t!=null)return t
return null},
bF(){return this.v()!=null},
aB(){return new A.ap(this.b6(),u.p)},
b6(){var t=this
return function(){var s=0,r=2,q=[],p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a
return function $async$aB(a0,a1,a2){if(a1===1){q.push(a2)
s=r}for(;;)switch(s){case 0:a=t.v()
if(a!=null){t.R(a)
s=1
break}p=t.a,o=p.a.r,n=o.length,m=t.Q,l=t.b.a,k=t.y,j=p.f,i=t.as,h=t.x,g=0
case 3:if(!(g<o.length)){s=5
break}f=o[g]
e=p.d
e===$&&A.b3()
d=f.a
if(!(d<e.length)){A.a(e,d)
s=1
break}c=e[d]
a=t.v()
if(a!=null){t.R(a)
s=1
break}if(!k.ap(0,d)&&j.D(d)){e=j.j(0,d)
e.toString
B.a.k(m,e)
i.k(0,d);++t.k2
s=4
break}++t.k1
s=6
return a0.an(t.ak(c,l))
case 6:if(c.r)i.k(0,d)
if(t.ay!=null){B.a.k(m,t.ac(c,!1))
p=t.ay
p.toString
t.E(p,t.CW)
s=1
break}b=f.e===0||t.Z(c,h,!0)
a=t.v()
if(a!=null){t.R(a)
s=1
break}if(!(t.S(c,!1)<=1)){t.E(B.c,"Residual callback changed during evaluation.")
s=1
break}B.a.k(m,t.ac(c,b))
s=7
return a0.b=0,1
case 7:case 4:o.length===n||(0,A.i)(o),++g
s=3
break
case 5:s=t.r.length!==0?8:9
break
case 8:s=10
return a0.an(t.aK())
case 10:if(t.at!=null){s=1
break}case 9:a=t.v()
t.R(a==null?B.n:a)
case 1:return 0
case 2:return a0.c=q.at(-1),3}}}},
aK(){return new A.ap(this.bt(),u.p)},
bt(){var t=this
return function(){var s=0,r=2,q=[],p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6,b7,b8,b9,c0,c1,c2,c3,c4,c5,c6,c7,c8,c9,d0,d1,d2,d3,d4,d5,d6,d7,d8,d9,e0,e1,e2,e3,e4,e5,e6,e7,e8,e9,f0,f1,f2,f3,f4,f5,f6,f7,f8,f9,g0
return function $async$aK(g1,g2,g3){if(g2===1){q.push(g3)
s=r}for(;;)A:switch(s){case 0:for(p=t.r,o=p.length,n=t.a,m=n.a,l=m.a,k=l.length,j=t.x,i=0;i<p.length;p.length===o||(0,A.i)(p),++i){h=p[i]
g=h.a
if(!(g<k)){A.a(l,g)
s=1
break A}f=l[g]
if(!(g<j.length)){A.a(j,g)
s=1
break A}A.i8(f.r,j[g],h.c)}o=B.a.gaR(t.aj())
t.cy=o
if(!isFinite(o)){t.E(B.c,"Preference objective is non-finite.")
s=1
break}o=m.r,m=o.length,g=t.Q,f=t.w,e=f.b,d=t.b,c=d.f,b=f.c,a=f.f,a0=f.w,a1=f.a,a2=f.e,a3=d.w,d=d.x,a4=f.d,f=f.r,a5=t.gal(),a6=u.S,a7=u.q,a8=A.A(p),a9=a8.h("p(1)"),a8=a8.h("ac<1>"),b0=a8.h("e.E"),i=0
case 3:if(!(i<o.length)){s=5
break}b1=o[i]
b2=A.ek(new A.ac(p,a9.a(new A.dG(b1)),a8),b0)
if(b2.length===0){s=4
break}b3=n.d
b3===$&&A.b3()
b4=b1.a
if(!(b4<b3.length)){A.a(b3,b4)
s=1
break}b5=b3[b4]
b4=A.F(a6,a7)
for(b3=b1.b,b6=b3.length,b7=0;b7<b3.length;b3.length===b6||(0,A.i)(b3),++b7){b8=b3[b7]
if(!(b8>=0&&b8<k)){A.a(l,b8)
s=1
break A}b9=l[b8]
b4.l(0,b8,new Float64Array(b9.r.a))}b6=b1.f
c0=new Float64Array(b6)
c1=new Float64Array(b6)
b6=b1.c,b9=b5.c,c2=b5.d,c3=!1,c4=0
case 6:if(!!c3){s=8
break}c5=t.v()
if(c5!=null){t.R(c5)
s=1
break}if(!t.Z(b5,j,!0)){p=t.v()
if(p==null)p=B.c
t.E(p,t.ax)
s=1
break}c6=t.bw(b5,b2)
c7=c6.a
if(!isFinite(c7)||!isFinite(c6.c)||B.b.O(c6.d,new A.dH())){t.E(B.c,"Preference objective or derivative is non-finite.")
s=1
break}if(c6.b<=a){s=8
break}c8=b5.gC()
c9=c6.d
d0=A.iG(c8.a,c9,a3,d,a4,f,a5)
c5=t.v()
if(c5!=null){t.R(c5)
s=1
break}d1=d0.a
if(d1!==B.d){t.E(d1===B.j?B.p:B.c,"The preference nullspace projection did not converge.")
s=1
break}d1=d0.b
d2=A.M(d1)
if(d2<=a2*Math.max(1,A.M(c9))){s=8
break}if(c4>=a1){t.E(B.p,"Preference iteration budget reached; hard constraints remain feasible, but this transaction was not committed.")
s=1
break}++t.db
for(c9=b3.length,b7=0;b7<b3.length;b3.length===c9||(0,A.i)(b3),++b7){b8=b3[b7]
d3=b4.j(0,b8)
d3.toString
if(!(b8>=0&&b8<j.length)){A.a(j,b8)
s=1
break A}B.b.H(d3,0,j[b8])}B.b.H(c0,0,b9)
B.b.H(c1,0,c2)
d4=new A.dJ(t,b1,b4,b5,c0,c1)
d5=t.bv(b5,b2,d1)
if(!isFinite(d5)||d5<=0){t.E(B.c,"Preference directional curvature is undefined.")
s=1
break}d6=d2*d2/d5
if(d2*d6>a0)d6=a0/d2
c9=d1.length,d7=!1,d8=null,d9=0
case 9:if(!(e0=!1,d9<e)){s=11
break}d4.$0()
for(d3=b3.length,e1=-d6,e2=!0,e3=0,b7=0;b7<b3.length;b3.length===d3||(0,A.i)(b3),++b7){b8=b3[b7]
if(!(b8>=0&&b8<k)){A.a(l,b8)
s=1
break A}e4=l[b8]
e5=b6.j(0,b8)
e5.toString
e6=c8.x.j(0,b8)
for(e7=e6.length,e8=e4.f,e9=e8.length,f0=e6.$flags|0,f1=0;f1<e7;++f1){f2=e5+f1
if(!(f2<c9)){A.a(d1,f2)
s=1
break A}f2=d1[f2]
if(!(f1<e9)){A.a(e8,f1)
s=1
break A}f3=e8[f1]
f0&2&&A.n(e6)
e6[f1]=e1*f2*f3}e5=e4.r
e7=b4.j(0,b8)
e7.toString
if(!(b8<j.length)){A.a(j,b8)
s=1
break A}e5.aX(e7,e6,j[b8])
e7=e4.d
f0=e7.length
f2=e4.e
f3=f2.length
f1=0
for(;;){if(!(b8<j.length)){A.a(j,b8)
s=1
break A}f4=j[b8]
if(!(f1<f4.length))break
f5=f4[f1]
if(!(f1<f0)){A.a(e7,f1)
s=1
break A}f6=e7[f1]
if(!(f1<f3)){A.a(f2,f1)
s=1
break A}f6=B.m.ao(f5,f6,f2[f1])
f4.$flags&2&&A.n(f4)
f4[f1]=f6
if(!(b8<j.length)){A.a(j,b8)
s=1
break A}f6=j[b8]
if(!(f1<f6.length)){A.a(f6,f1)
s=1
break A}f6=f6[f1]
f4=b4.j(0,b8)
if(!(f1<f4.length)){A.a(f4,f1)
s=1
break A}f4=f4[f1]
if(!(f1<e9)){A.a(e8,f1)
s=1
break A}f7=(f6-f4)/e8[f1]
e3+=f7*f7;++f1}if(!(b8<j.length)){A.a(j,b8)
s=1
break A}e2=B.r.a6(e2,e5.a3(j[b8]))}if(e2&&Math.sqrt(e3)<=c){d4.$0()
c3=!0
s=11
break}s=e2?12:14
break
case 12:++t.dy
s=15
return g1.an(t.ak(b5,b))
case 15:c5=t.v()
if(c5!=null){d4.$0()
t.R(c5)
s=1
break}if(t.ay==null&&t.S(b5,!1)<=1){f8=t.aM(b5,b2,!1)
d3=f8.a
e1=!1
if(isFinite(d3))if(d3<c7)d3=d3<=c7-0.0001*d6*d2*d2||f8.b<=a
else d3=e1
else d3=e1
if(d3){++t.dx
if(f8.b<=a)c3=!0
e0=!0
d7=!0
s=11
break}d7=!0}else d8=t.ay
s=13
break
case 14:d8=B.c
case 13:d6*=0.5
s=16
return g1.b=0,1
case 16:case 10:++d9
s=9
break
case 11:if(!e0&&!c3){d4.$0()
if(d7)p=B.l
else p=d8==null?B.l:d8
t.E(p,"No feasible improving preference step was found; the transaction was not committed.")
s=1
break}s=17
return g1.b=0,1
case 17:case 7:++c4
s=6
break
case 8:if(!t.Z(b5,j,!0)||!(t.S(b5,!1)<=1)){p=t.v()
if(p==null)p=B.c
o=t.ax
t.E(p,o==null?"Required constraints failed final preference validation.":o)
s=1
break}f9=t.ac(b5,!0)
g0=B.a.bT(g,new A.dI(b1))
if(g0>=0)B.a.l(g,g0,f9)
else B.a.k(g,f9)
case 4:o.length===m||(0,A.i)(o),++i
s=3
break
case 5:t.cx=t.aI(t.aj()[1]<=a?B.M:B.w)
case 1:return 0
case 2:return g1.c=q.at(-1),3}}}},
aM(b3,b4,b5){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2
u.Q.a(b4)
t=b3.a
s=t.e
r=new Float64Array(s)
q=A.F(u.S,u.i)
for(p=b4.length,o=this.x,n=this.a.a.a,m=n.length,t=t.c,l=0,k=0,j=0;j<b4.length;b4.length===p||(0,A.i)(b4),++j){i=b4[j]
h=i.a
g=i.b
if(!(h<m))return A.a(n,h)
f=n[h]
e=f.r.a
d=t.j(0,h)
d.toString
b3.gC().w.j(0,h).toString
for(c=f.f,b=c.length,a=g.c,a0=g.d,a1=a0.length,a2=o.length,a3=i.c,a4=a3.length,a5=0,a6=0,a7=0;a7<e;++a7){if(!(a7<a1))return A.a(a0,a7)
a8=a0[a7]
if(!(h<a2))return A.a(o,h)
a9=o[h]
if(!(a7<a9.length))return A.a(a9,a7)
a9=a9[a7]
if(!(a7<a4))return A.a(a3,a7)
b0=(a9-a3[a7])/a8
a5+=b0*b0
if(!b5)continue
if(!(a7<b))return A.a(c,a7)
b1=c[a7]/a8
a9=d+a7
if(!(a9<s))return A.a(r,a9)
b2=r[a9]
if(!(a9<s))return A.a(r,a9)
r[a9]=b2+a*b0*b1
a6=Math.max(a6,a*b1*b1)
b5=!0}l+=0.5*a*a5
k=Math.max(k,Math.sqrt(a5))
d=q.j(0,h)
if(d==null)d=0
q.l(0,h,d+a6)}return new A.dB(l,k,q.a===0?1:new A.Y(q,q.$ti.h("Y<2>")).c4(0,B.A),r)},
bw(a,b){return this.aM(a,b,!0)},
aj(){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b
for(t=this.r,s=t.length,r=this.x,q=0,p=0,o=0;o<t.length;t.length===s||(0,A.i)(t),++o){n=t[o]
for(m=n.c,l=m.length,k=n.a,j=r.length,i=n.b,h=i.d,g=h.length,f=0,e=0;e<l;++e){if(!(k<j))return A.a(r,k)
d=r[k]
if(!(e<d.length))return A.a(d,e)
d=d[e]
c=m[e]
if(!(e<g))return A.a(h,e)
b=(d-c)/h[e]
f+=b*b}q+=0.5*i.c*f
p=Math.max(p,Math.sqrt(f))}return A.d([q,p],u.n)},
bv(a5,a6,a7){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4
u.Q.a(a6)
for(t=a6.length,s=a7.length,r=this.a.a.a,q=r.length,p=a5.a.c,o=0,n=0;n<a6.length;a6.length===t||(0,A.i)(a6),++n){m=a6[n]
l=m.a
if(!(l<q))return A.a(r,l)
k=r[l]
j=p.j(0,l)
j.toString
i=a5.gC().w.j(0,l)
for(l=k.r.a,h=m.b,g=h.d,f=g.length,h=h.c,e=i.length,d=k.f,c=d.length,b=0;b<l;++b){for(a=b*l,a0=0,a1=0;a1<l;++a1){a2=a+a1
if(!(a2<e))return A.a(i,a2)
a2=i[a2]
if(!(a1<c))return A.a(d,a1)
a3=d[a1]
a4=j+a1
if(!(a4<s))return A.a(a7,a4)
a0+=a2*a3*a7[a4]}if(!(b<f))return A.a(g,b)
a0/=g[b]
o+=h*a0*a0}}return o},
aI(a){this.aj()
this.cy.toString
return new A.d1()},
ak(a,b){return new A.ap(this.bD(a,b),u.p)},
bD(a,b){var t=this
return function(){var s=a,r=b
var q=0,p=2,o=[],n,m,l,k,j,i,h,g,f,e,d,c,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6,b7,b8,b9,c0,c1,c2,c3,c4,c5,c6,c7,c8,c9,d0,d1,d2,d3,d4,d5,d6,d7,d8,d9,e0,e1
return function $async$ak(e2,e3,e4){if(e3===1){o.push(e4)
q=p}for(;;)A:switch(q){case 0:t.CW=t.ay=null
n=s.a
m=t.x
if(!t.Z(s,m,!1)){m=t.v()
t.ay=m==null?B.c:m
t.CW=t.ax
q=1
break}q=3
return e2.b=0,1
case 3:l=t.b
k=l.c
j=A.bq(m,!0,u.q)
for(i=n.b,h=i.length,g=0;g<i.length;i.length===h||(0,A.i)(i),++g){f=i[g]
e=s.gC().y.j(0,f)
e.toString
B.a.l(j,f,e)}h=l.f
e=t.a.a.a
d=e.length
c=n.c
a0=s.d
a1=l.b
a2=l.d
a3=t.gal()
a4=u.F
l=l.e
a5=s.c
a6=2
a7=B.p
a8=0
case 4:if(!(a8<r&&!(t.S(s,!1)<=1))){q=5
break}a9=t.v()
if(a9!=null){t.ay=a9
q=1
break}if(n.e===0){a7=B.l
q=5
break}if(!t.Z(s,m,!0)){m=t.v()
t.ay=m==null?B.c:m
t.CW=t.ax
q=1
break}++t.id
b0=s.gC()
b1=b0.a
b2=b0.e
b1.P(a0,b2)
b3=b0.d
b1.aW(b3)
for(b4=0,b5=1e-12,b6=0;b7=n.e,b6<b7;++b6){if(!(b6<b2.length)){A.a(b2,b6)
q=1
break A}b4=Math.max(b4,Math.abs(b2[b6]))
if(!(b6<b3.length)){A.a(b3,b6)
q=1
break A}b5=Math.max(b5,b3[b6])}B.b.T(b3,0,b7,b5)
b8=0.5*A.a1(a0,a0)
if(!isFinite(b8)||!isFinite(b4)||B.b.O(b3,new A.dK())){a7=B.c
q=5
break}if(b4<=l){a7=B.l
q=5
break}++t.fy
a4.a(a3)
b7=b1.b
b9=(b7<=64&&(b1.a+b7)*b7<=262144?B.C:B.K).aA(b1,a0,k,b3,a1,a2,a3)
t.go=t.go+b9.c
a9=t.v()
if(a9!=null){t.ay=a9
q=1
break}b3=b9.a
q=b3!==B.d?7:8
break
case 7:if(b3===B.k){t.ay=B.U
q=1
break}k*=a6
a6*=2
a7=b3===B.j?B.p:B.c
if(!isFinite(k)||k>1e30){q=5
break}q=9
return e2.b=0,1
case 9:q=6
break
case 8:b3=b0.f
b7=b9.b
B.b.H(b3,0,b7)
for(c0=i.length,c1=b7.length,c2=!0,g=0;g<i.length;i.length===c0||(0,A.i)(i),++g){f=i[g]
if(!(f>=0&&f<d)){A.a(e,f)
q=1
break A}c3=e[f]
c4=c.j(0,f)
c4.toString
c5=b0.x.j(0,f)
for(c6=c5.length,c7=c3.f,c8=c7.length,c9=c5.$flags|0,d0=0;d0<c6;++d0){d1=c4+d0
if(!(d1<c1)){A.a(b7,d1)
q=1
break A}d1=b7[d1]
if(!(d0<c8)){A.a(c7,d0)
q=1
break A}d2=c7[d0]
c9&2&&A.n(c5)
c5[d0]=d1*d2}c6=c3.r
if(!(f<m.length)){A.a(m,f)
q=1
break A}c9=m[f]
if(!(f<j.length)){A.a(j,f)
q=1
break A}c6.aX(c9,c5,j[f])
c9=c3.d
d1=c9.length
d2=c3.e
d3=d2.length
d0=0
for(;;){if(!(f<j.length)){A.a(j,f)
q=1
break A}d4=j[f]
if(!(d0<d4.length))break
d5=d4[d0]
if(!(d0<d1)){A.a(c9,d0)
q=1
break A}d6=c9[d0]
if(!(d0<d3)){A.a(d2,d0)
q=1
break A}d6=B.m.ao(d5,d6,d2[d0])
d4.$flags&2&&A.n(d4)
d4[d0]=d6
d6=c4+d0
if(!(f<j.length)){A.a(j,f)
q=1
break A}d4=j[f]
if(!(d0<d4.length)){A.a(d4,d0)
q=1
break A}d4=d4[d0]
if(!(f<m.length)){A.a(m,f)
q=1
break A}d5=m[f]
if(!(d0<d5.length)){A.a(d5,d0)
q=1
break A}d5=d5[d0]
if(!(d0<c8)){A.a(c7,d0)
q=1
break A}d7=c7[d0]
b3.$flags&2&&A.n(b3)
if(!(d6<b3.length)){A.a(b3,d6)
q=1
break A}b3[d6]=(d4-d5)/d7;++d0}if(!(f<j.length)){A.a(j,f)
q=1
break A}c2=B.r.a6(c2,c6.a3(j[f]))}if(A.M(b3)<=h){a7=B.l
q=5
break}d8=!1
if(c2&&t.aF(s,j,!1,!0)){b7=b0.c
d9=0.5*A.a1(b7,b7)
c0=b0.r
b1.U(b3,c0)
e0=-A.a1(b2,b3)-0.5*A.a1(c0,c0)
e1=e0>0?(b8-d9)/e0:-1
if(isFinite(d9))if(!(t.S(s,!0)<=1)){b1=d9<b8&&e1>0.0001
d8=b1}else d8=!0
if(d8){for(b1=i.length,g=0;g<i.length;i.length===b1||(0,A.i)(i),++g){f=i[g]
if(!(f>=0&&f<m.length)){A.a(m,f)
q=1
break A}b2=m[f]
if(!(f<j.length)){A.a(j,f)
q=1
break A}B.b.H(b2,0,j[f])}B.b.H(a5,0,b0.b)
B.b.H(a0,0,b7)
k=B.m.ao(k*Math.max(0.3333333333333333,1-Math.pow(2*e1-1,3)),1e-15,1e30)
a6=2}}a9=t.v()
if(a9!=null){t.ay=a9
q=1
break}if(!d8){k*=a6
a6*=2}if(!isFinite(k)||k>1e30){a7=B.l
q=5
break}q=10
return e2.b=0,1
case 10:case 6:++a8
q=4
break
case 5:if(!(t.S(s,!1)<=1)){t.ay=a7
t.CW="Required equations remain outside tolerance; local nonconvergence does not prove infeasibility."}case 1:return 0
case 2:return e2.c=o.at(-1),3}}}},
aF(b7,b8,b9,c0){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6=this
u.E.a(b8)
t=c0?b7.gC().b:b7.c
s=c0?b7.gC().c:b7.d
b6.ax=null
try{if(b9)for(a3=b7.a.b,a4=a3.length,a5=b6.a.a.a,a6=0;a6<a3.length;a3.length===a4||(0,A.i)(a3),++a6){r=a3[a6]
a7=B.a.j(a5,r)
a8=B.a.j(b8,r)
a9=b7.gC().w.j(0,r)
a9.toString
a7.r.c2(a8,a9)}q=0
a3=b7.a.d
a4=b6.a.a
a5=a4.a
a7=!b9
a4=a4.b
a8=a4.length
for(;;){a9=q
b0=a3.length
if(typeof a9!=="number")return a9.G()
if(!(a9<b0))break
if(b6.v()!=null)return!1
p=B.a.j(a3,q)
a9=p.a
if(!(a9>=0&&a9<a8))return A.a(a4,a9)
o=a4[a9]
a9=b7.gC()
n=B.a.j(a9.z,q)
m=B.a.j(a9.Q,q)
l=0
for(;;){b0=l
b1=J.z(n)
if(typeof b0!=="number")return b0.G()
if(!(b0<b1))break
b0=l
b1=B.a.j(p.b,l)
if(!(b1<b8.length))return A.a(b8,b1)
J.ec(n,b0,b8[b1])
if(b9)B.b.T(J.o(m,l),0,J.o(m,l).length,0)
b0=l
if(typeof b0!=="number")return b0.A()
l=b0+1}k=B.a.j(a9.as,q)
J.fR(k,0,J.z(k),0/0)
if(o instanceof A.aX){b0=o.a
b1=o.c
b2=o.r
b3=b9?m:null
b4=p.e
A.fn(b0,b1,b2,n,k,b3,p.f,b4)
if(b9)b6.k3=b6.k3+p.f}else{b0=b9?m:null
o.bP(n,k,b0)}++b6.fr
if(b9)++b6.fx
j=0
for(;;){b0=j
b1=o.c
if(typeof b0!=="number")return b0.G()
if(!(b0<b1))break
A:{b0=p.c
b1=j
if(typeof b1!=="number")return A.aK(b1)
i=b0+b1
J.ec(t,i,J.o(k,j))
J.ec(s,i,J.o(k,j)/B.a.j(o.f,j))
if(!isFinite(J.o(s,i))){b6.ax="Non-finite residual in "+o.a+"."
return!1}if(a7)break A
h=0
for(;;){b0=h
b1=J.z(n)
if(typeof b0!=="number")return b0.G()
if(!(b0<b1))break
B:{g=B.a.j(p.b,h)
f=B.a.j(a5,g)
if(f.c)break B
b0=a9.w.j(0,g)
b0.toString
e=b0
d=f.r.a
c=f.r.a
b=0
for(;;){b0=b
b1=c
if(typeof b0!=="number")return b0.G()
if(typeof b1!=="number")return A.aK(b1)
if(!(b0<b1))break
a=0
a0=0
for(;;){b0=a0
b1=d
if(typeof b0!=="number")return b0.G()
if(typeof b1!=="number")return A.aK(b1)
if(!(b0<b1))break
b0=a
b1=J.o(m,h)
b2=j
b3=d
if(typeof b2!=="number")return b2.t()
if(typeof b3!=="number")return A.aK(b3)
b4=a0
if(typeof b4!=="number")return A.aK(b4)
b4=b2*b3+b4
if(b4>>>0!==b4||b4>=b1.length)return A.a(b1,b4)
b4=b1[b4]
b1=a0
b3=c
if(typeof b1!=="number")return b1.t()
if(typeof b3!=="number")return A.aK(b3)
b2=b
if(typeof b2!=="number")return A.aK(b2)
b2=J.o(e,b1*b3+b2)
if(typeof b0!=="number")return b0.A()
a=b0+b4*b2
b0=a0
if(typeof b0!=="number")return b0.A()
a0=b0+1}b0=a
b1=B.a.j(f.f,b)
if(typeof b0!=="number")return b0.t()
a1=b0*b1/B.a.j(o.f,j)
if(!isFinite(a1)){b6.ax="Non-finite Jacobian in "+o.a+"."
return!1}b0=a9.a
b1=B.a_.j(b0.c,i)
b2=B.a.j(p.d,h)
b3=b
if(typeof b3!=="number")return A.aK(b3)
B.b.l(b0.e,b1+b2+b3,a1)
b0=b
if(typeof b0!=="number")return b0.A()
b=b0+1}}b0=h
if(typeof b0!=="number")return b0.A()
h=b0+1}}b0=j
if(typeof b0!=="number")return b0.A()
j=b0+1}a9=q
if(typeof a9!=="number")return a9.A()
q=a9+1}if(!c0)b7.r=!0
return!0}catch(b5){a2=A.eD(b5)
b6.ax="Residual evaluation failed: "+A.j(a2)
return!1}},
Z(a,b,c){return this.aF(a,b,c,!1)},
S(a,b){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d=b?a.gC().b:a.c
for(t=a.a.d,s=t.length,r=d.length,q=this.a.a.b,p=q.length,o=0,n=0;n<s;++n){m=t[n]
l=m.a
if(!(l>=0&&l<p))return A.a(q,l)
k=q[l]
for(l=k.c,j=m.c,i=k.e,h=i.length,g=0;g<l;++g){f=j+g
if(!(f<r))return A.a(d,f)
f=d[f]
if(!(g<h))return A.a(i,g)
e=Math.abs(f)/i[g]
if(!isFinite(e))return 1/0
o=Math.max(o,e)}}return o},
bs(a){return this.S(a,!1)},
ac(a9,b0){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2=this,a3=a9.a,a4=A.d([],u.s),a5=a3.e,a6=a2.b,a7=a6.w,a8=a5<=a7&&a3.f*a5<=a6.x
if(!a8)a9.f=null
if(a5===0||a3.f===0)t=0
else if(b0&&a8){s=a9.f
if(s!=null){a5=a9.gC()
a5=s.b===a6.r&&s.c===a7&&s.d===a6.x&&A.ib(s.a,a5.a.e)}else a5=!1
if(a5){t=s.e
B.a.M(a4,s.f);++a2.ok}else{a5=a9.gC().a
r=a5.c6();++a2.k4
q=a6.r
p=a2.gal()
o=A.fw(r,a3.f,a3.e,q,p)
t=o==null?null:o.a
n=t!=null
if(n&&a3.f>t){m=r.length
l=new Float64Array(m)
for(k=a3.f,j=a3.e,i=0;i<k;++i)for(h=i*j,g=0;g<j;++g){f=g*k+i
e=h+g
if(!(e<m))return A.a(r,e)
e=r[e]
if(!(f<m))return A.a(l,f)
l[f]=e}++a2.k4
d=A.fw(l,a3.e,a3.f,q,p)
n=d!=null&&d.a===t
if(n){p=d.b
c=A.dg(p,A.A(p).c)
for(p=a3.d,m=p.length,k=a2.a.a.b,j=k.length,b=0;b<p.length;p.length===m||(0,A.i)(p),++b){a=p[b]
h=a.a
if(!(h>=0&&h<j))return A.a(k,h)
a0=k[h]
for(h=a0.c,f=a.c,a1=!0,i=0;i<h;++i)a1=B.r.a6(a1,!c.ap(0,f+i))
if(a1)B.a.k(a4,a0.a)}}}if(n){t.toString
a9.f=new A.dC(new Float64Array(A.G(a5.e)),q,a7,a6.x,t,A.B(a4,u.N))}}}else t=null
a5=u.N
A.B(J.fW(a3.b,new A.dE(a2),u.z),a5)
a6=a3.d
a7=A.A(a6)
A.B(new A.a9(a6,a7.h("@(1)").a(new A.dF(a2)),a7.h("a9<1,@>")),a5)
a7=a3.e
A.B(a4,a5)
a2.bs(a9)
return new A.aw(a3.a,a7,t)},
E(a7,a8){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4=this,a5=a4.a,a6=a4.f
if(a5.w!==a6)a7=B.x
t=a4.z
if(t.b==null)t.b=$.dm.$0()
if(a4.cy!=null)s=a4.cx==null||a7!==B.n
else s=!1
if(s){switch(a7.a){case 0:s=B.w
break
case 1:s=B.O
break
case 2:s=B.P
break
case 3:s=B.Q
break
case 4:s=B.N
break
case 5:s=B.R
break
case 6:s=B.S
break
default:s=null}a4.cx=a4.aI(s)}s=u.N
r=u.o
q=A.F(s,r)
for(p=a5.a,o=p.r,n=o.length,m=p.b,l=m.length,k=u.i,j=a4.as,i=0;i<o.length;o.length===n||(0,A.i)(o),++i){h=o[i]
g=h.a
if(!j.ap(0,g))continue
f=a5.d
f===$&&A.b3()
if(!(g<f.length))return A.a(f,g)
e=f[g]
for(g=h.d,f=g.length,d=e.c,c=d.length,b=0;b<g.length;g.length===f||(0,A.i)(g),++b){a=g[b]
a0=a.a
if(!(a0>=0&&a0<l))return A.a(m,a0)
a1=m[a0]
a0=a.c
a2=A.bq(new Float64Array(d.subarray(a0,A.hM(a0,a0+a1.c,c))),!1,k)
a2.$flags=3
q.l(0,a1.a,a2)}}o=a4.x
n=A.id(p,o)
r=A.eM(q,s,r)
s=a4.Q
m=A.B(s,u.M)
p.gbX()
A.h6(t.gbM())
a4.at=new A.d6(a7,n,r,m)
if(a5.w!==a6)return
if(a7===B.n){a5.sbl(A.dQ(o))
a5.b=u.E.a(A.dQ(o))
a5.e.c5(a4.y)
a5.r=a4.b
for(a6=s.length,a5=a5.f,i=0;i<s.length;s.length===a6||(0,A.i)(s),++i){a3=s[i]
a5.l(0,a3.a,a3)}}else{a6=a5.c
if(a6!=null){a5.b=u.E.a(A.dQ(a6))
a5.e.M(0,a4.y)}}},
R(a){return this.E(a,null)}}
A.dG.prototype={
$1(a){return this.a.c.D(u.bd.a(a).a)},
$S:20}
A.dH.prototype={
$1(a){return!isFinite(a)},
$S:0}
A.dJ.prototype={
$0(){var t,s,r,q,p,o,n,m,l=this
for(t=l.b.b,s=t.length,r=l.a.x,q=l.c,p=0;p<t.length;t.length===s||(0,A.i)(t),++p){o=t[p]
if(!(o>=0&&o<r.length))return A.a(r,o)
n=r[o]
m=q.j(0,o)
m.toString
B.b.H(n,0,m)}t=l.d
B.b.H(t.c,0,l.e)
B.b.H(t.d,0,l.f)},
$S:21}
A.dI.prototype={
$1(a){return u.M.a(a).a===this.a.a},
$S:22}
A.dK.prototype={
$1(a){return!isFinite(a)},
$S:0}
A.dE.prototype={
$1(a){var t
A.x(a)
t=this.a.a.a.a
if(!(a>=0&&a<t.length))return A.a(t,a)
return t[a].a},
$S:23}
A.dF.prototype={
$1(a){var t=this.a.a.a.b,s=u.ak.a(a).a
if(!(s>=0&&s<t.length))return A.a(t,s)
return t[s].a},
$S:24}
A.e9.prototype={
$1(a){var t=this.a,s=t.length
if(!(a>=0&&a<s))return A.a(t,a)
return new A.bc(t[a],t[B.f.b2(a+1,s)])},
$S:25}
A.e7.prototype={
$2(a,b){var t,s,r
A.ar(a)
u.o.a(b)
if(!B.h.b5(a,"constraint"))return
t=A.hg(B.h.b7(a,10),null)
if(t==null)return
s=J.fS(b,0,new A.e6(),u.i)
r=s
if(typeof r!=="number")return r.b1()
if(r>0.000001)B.a.k(this.a,new A.a8(t,s,u.v))},
$S:26}
A.e6.prototype={
$2(a,b){return Math.max(A.ad(a),Math.abs(A.ad(b)))},
$S:27}
A.e8.prototype={
$2(a,b){var t=u.v
t.a(a)
return B.m.a1(t.a(b).b,a.b)},
$S:28}
A.e2.prototype={
$1(a){return A.iI(A.ar(a))},
$S:29};(function aliases(){var t=J.aj.prototype
t.b8=t.i
t=A.u.prototype
t.b9=t.az})();(function installTearOffs(){var t=hunkHelpers._static_0,s=hunkHelpers._static_1,r=hunkHelpers._instance_0u,q=hunkHelpers.installStaticTearOff
t(A,"i7","he",2)
s(A,"io","hN",3)
r(A.cD.prototype,"gal","bF",19)
q(A,"iF",2,null,["$1$2","$2"],["fz",function(a,b){return A.fz(a,b,u.H)}],30,0)})();(function inheritance(){var t=hunkHelpers.mixin,s=hunkHelpers.inherit,r=hunkHelpers.inheritMany
s(A.r,null)
r(A.r,[A.ei,J.cf,A.bz,J.av,A.q,A.dp,A.e,A.a6,A.bH,A.X,A.aD,A.aU,A.b6,A.bI,A.al,A.H,A.ds,A.dj,A.S,A.dd,A.bo,A.bp,A.Z,A.cz,A.dL,A.aG,A.cC,A.aB,A.u,A.bT,A.c1,A.c3,A.dz,A.c5,A.dv,A.cm,A.bA,A.dw,A.c8,A.a8,A.bw,A.dr,A.aW,A.v,A.dq,A.K,A.c4,A.cr,A.bX,A.d2,A.ax,A.bN,A.ay,A.bf,A.d5,A.bc,A.be,A.cQ,A.ca,A.cb,A.bg,A.cY,A.cG,A.cd,A.bd,A.cc,A.d1,A.aw,A.d6,A.d7,A.aF,A.az,A.bU,A.dO,A.dC,A.ao,A.dB,A.cD])
r(J.cf,[J.bi,J.bk,J.bm,J.aQ,J.aS,J.bl,J.aP])
r(J.bm,[J.aj,J.k,A.aV,A.bv])
r(J.aj,[J.cn,J.bE,J.a4])
s(J.cg,A.bz)
s(J.d9,J.k)
r(J.bl,[J.bj,J.ci])
r(A.q,[A.aT,A.bD,A.cj,A.cw,A.cq,A.cy,A.bn,A.bY,A.a2,A.bG,A.cv,A.bB,A.c2])
r(A.e,[A.bb,A.ac,A.ap])
r(A.bb,[A.Q,A.P,A.Y])
r(A.Q,[A.bC,A.a9,A.cB])
s(A.aY,A.aD)
s(A.aE,A.aY)
s(A.b_,A.aU)
s(A.bF,A.b_)
s(A.b7,A.bF)
s(A.b9,A.b6)
r(A.al,[A.b8,A.bO])
s(A.ba,A.b8)
r(A.H,[A.ce,A.c_,A.c0,A.cu,A.dZ,A.e0,A.e4,A.e5,A.dT,A.cS,A.cT,A.cW,A.cU,A.cV,A.cR,A.cX,A.cZ,A.d3,A.d4,A.du,A.cN,A.cH,A.cJ,A.d_,A.d0,A.dG,A.dH,A.dI,A.dK,A.dE,A.dF,A.e9,A.e2])
s(A.aO,A.ce)
r(A.c_,[A.dk,A.cI,A.cK,A.cL,A.cM,A.dJ])
s(A.bx,A.bD)
r(A.cu,[A.cs,A.aN])
r(A.S,[A.a5,A.cA])
r(A.c0,[A.e_,A.de,A.di,A.dA,A.dS,A.dR,A.cO,A.e7,A.e6,A.e8])
s(A.a0,A.bv)
r(A.a0,[A.bJ,A.bL])
s(A.bK,A.bJ)
s(A.bt,A.bK)
s(A.bM,A.bL)
s(A.bu,A.bM)
s(A.br,A.bt)
s(A.bs,A.bu)
s(A.aZ,A.cy)
s(A.aA,A.bO)
s(A.ck,A.bn)
s(A.da,A.c1)
r(A.c3,[A.dc,A.db])
s(A.dy,A.dz)
r(A.a2,[A.by,A.bh])
r(A.dv,[A.ah,A.ai,A.a_])
s(A.c7,A.ca)
s(A.aX,A.bg)
t(A.bJ,A.u)
t(A.bK,A.X)
t(A.bL,A.u)
t(A.bM,A.X)
t(A.b_,A.bT)})()
var v={G:typeof self!="undefined"?self:globalThis,typeUniverse:{eC:new Map(),tR:{},eT:{},tPV:{},sEA:[]},mangledGlobalNames:{c:"int",h:"double",af:"num",m:"String",p:"bool",bw:"Null",f:"List",r:"Object",R:"Map",O:"JSObject"},mangledNames:{},types:["p(h)","f<v>(f<f<v>>)","c()","@(@)","~(r?,r?)","p(c)","f<c>()","ak<c>()","@(@,m)","@(m)","~(@,@)","ax(C,c,ah[c?])","~(c)","bN({cancelled:p,finite:p,iterationLimit:p})","h(c,c)","~(f<C>,C,f<C>?)","c(c,C)","c(c)","c(c,az)","p()","p(ao)","~()","p(aw)","m(c)","m(aF)","bc(c)","~(m,f<h>)","h(h,h)","c(a8<c,h>,a8<c,h>)","m(m)","0^(0^,0^)<af>"],interceptorsByTag:null,leafTags:null,arrayRti:Symbol("$ti"),rttc:{"3;":(a,b,c)=>d=>d instanceof A.aE&&a.b(d.a)&&b.b(d.b)&&c.b(d.c)}}
A.hC(v.typeUniverse,JSON.parse('{"a4":"aj","cn":"aj","bE":"aj","iP":"aV","bi":{"p":[],"I":[]},"bk":{"I":[]},"bm":{"O":[]},"aj":{"O":[]},"k":{"f":["1"],"O":[],"e":["1"]},"cg":{"bz":[]},"d9":{"k":["1"],"f":["1"],"O":[],"e":["1"]},"av":{"L":["1"]},"bl":{"h":[],"af":[]},"bj":{"h":[],"c":[],"af":[],"I":[]},"ci":{"h":[],"af":[],"I":[]},"aP":{"m":[],"eY":[],"I":[]},"aT":{"q":[]},"bb":{"e":["1"]},"Q":{"e":["1"]},"bC":{"Q":["1"],"e":["1"],"Q.E":"1","e.E":"1"},"a6":{"L":["1"]},"a9":{"Q":["2"],"e":["2"],"Q.E":"2","e.E":"2"},"ac":{"e":["1"],"e.E":"1"},"bH":{"L":["1"]},"aE":{"aY":[],"aD":[]},"b7":{"bF":["1","2"],"b_":["1","2"],"aU":["1","2"],"bT":["1","2"],"R":["1","2"]},"b6":{"R":["1","2"]},"b9":{"b6":["1","2"],"R":["1","2"]},"bI":{"L":["1"]},"b8":{"al":["1"],"ak":["1"],"e":["1"]},"ba":{"b8":["1"],"al":["1"],"ak":["1"],"e":["1"]},"ce":{"H":[],"a3":[]},"aO":{"H":[],"a3":[]},"bx":{"q":[]},"cj":{"q":[]},"cw":{"q":[]},"H":{"a3":[]},"c_":{"H":[],"a3":[]},"c0":{"H":[],"a3":[]},"cu":{"H":[],"a3":[]},"cs":{"H":[],"a3":[]},"aN":{"H":[],"a3":[]},"cq":{"q":[]},"a5":{"S":["1","2"],"eV":["1","2"],"R":["1","2"],"S.K":"1","S.V":"2"},"P":{"e":["1"],"e.E":"1"},"bo":{"L":["1"]},"Y":{"e":["1"],"e.E":"1"},"bp":{"L":["1"]},"aY":{"aD":[]},"aV":{"O":[],"I":[]},"bv":{"O":[]},"a0":{"aR":["1"],"O":[]},"bt":{"u":["h"],"a0":["h"],"f":["h"],"aR":["h"],"O":[],"e":["h"],"X":["h"]},"bu":{"u":["c"],"a0":["c"],"f":["c"],"aR":["c"],"O":[],"e":["c"],"X":["c"]},"br":{"C":[],"u":["h"],"a0":["h"],"f":["h"],"aR":["h"],"O":[],"e":["h"],"X":["h"],"I":[],"u.E":"h","X.E":"h"},"bs":{"eg":[],"u":["c"],"a0":["c"],"f":["c"],"aR":["c"],"O":[],"e":["c"],"X":["c"],"I":[],"u.E":"c","X.E":"c"},"cy":{"q":[]},"aZ":{"q":[]},"aG":{"L":["1"]},"ap":{"e":["1"],"e.E":"1"},"aA":{"al":["1"],"ak":["1"],"e":["1"]},"aB":{"L":["1"]},"S":{"R":["1","2"]},"aU":{"R":["1","2"]},"bF":{"b_":["1","2"],"aU":["1","2"],"bT":["1","2"],"R":["1","2"]},"al":{"ak":["1"],"e":["1"]},"bO":{"al":["1"],"ak":["1"],"e":["1"]},"cA":{"S":["m","@"],"R":["m","@"],"S.K":"m","S.V":"@"},"cB":{"Q":["m"],"e":["m"],"Q.E":"m","e.E":"m"},"bn":{"q":[]},"ck":{"q":[]},"h":{"af":[]},"c":{"af":[]},"f":{"e":["1"]},"ak":{"e":["1"]},"m":{"eY":[]},"bY":{"q":[]},"bD":{"q":[]},"a2":{"q":[]},"by":{"q":[]},"bh":{"q":[]},"bG":{"q":[]},"cv":{"q":[]},"bB":{"q":[]},"c2":{"q":[]},"cm":{"q":[]},"bA":{"q":[]},"aW":{"hj":[]},"c4":{"c9":[]},"cr":{"c9":[]},"bX":{"c9":[]},"c7":{"ca":[]},"aX":{"bg":[]},"eg":{"f":["c"],"e":["c"]},"C":{"f":["h"],"e":["h"]}}'))
A.hB(v.typeUniverse,JSON.parse('{"bb":1,"a0":1,"bO":1,"c1":2,"c3":2}'))
var u=(function rtii(){var t=A.bV
return{C:t("q"),q:t("C"),Z:t("a3"),M:t("aw"),_:t("cb"),A:t("bg"),r:t("e<bd>"),l:t("e<h>"),U:t("e<@>"),Y:t("e<c>"),W:t("k<v>"),w:t("k<C>"),c:t("k<aw>"),u:t("k<bd>"),k:t("k<bf>"),h:t("k<f<v>>"),B:t("k<f<C>>"),D:t("k<f<h>>"),G:t("k<f<c>>"),O:t("k<a8<c,h>>"),s:t("k<m>"),e:t("k<az>"),br:t("k<ao>"),d:t("k<aF>"),d7:t("k<bU>"),n:t("k<h>"),b:t("k<@>"),t:t("k<c>"),T:t("bk"),m:t("O"),L:t("a4"),da:t("aR<@>"),ab:t("f<v>(f<f<v>>)"),E:t("f<C>"),V:t("f<f<v>>"),a:t("f<m>"),Q:t("f<ao>"),ba:t("f<bU>"),o:t("f<h>"),j:t("f<@>"),aH:t("f<c>"),v:t("a8<c,h>"),cg:t("R<m,@>"),f:t("R<@,@>"),P:t("bw"),K:t("r"),cY:t("iQ"),cD:t("+()"),bz:t("ak<c>"),N:t("m"),R:t("I"),cr:t("bE"),bS:t("ac<c>"),J:t("az"),bd:t("ao"),ak:t("aF"),p:t("ap<c>"),y:t("p"),aU:t("p(c)"),i:t("h"),z:t("@"),S:t("c"),bc:t("eP<bw>?"),aQ:t("O?"),x:t("f<C>?"),aL:t("f<@>?"),cO:t("R<m,@>?"),X:t("r?"),aD:t("m?"),g:t("cC?"),cG:t("p?"),F:t("p()?"),I:t("h?"),a3:t("c?"),ae:t("af?"),H:t("af"),cQ:t("~(m,@)")}})();(function constants(){var t=hunkHelpers.makeConstList
B.V=J.cf.prototype
B.a=J.k.prototype
B.r=J.bi.prototype
B.f=J.bj.prototype
B.m=J.bl.prototype
B.h=J.aP.prototype
B.W=J.a4.prototype
B.X=J.bm.prototype
B.b=A.br.prototype
B.a_=A.bs.prototype
B.z=J.cn.prototype
B.t=J.bE.prototype
B.A=new A.aO(A.iF(),A.bV("aO<h>"))
B.B=new A.bX()
B.C=new A.c4()
B.u=function getTagFallback(o) {
  var s = Object.prototype.toString.call(o);
  return s.substring(8, s.length - 1);
}
B.D=function() {
  var toStringFunction = Object.prototype.toString;
  function getTag(o) {
    var s = toStringFunction.call(o);
    return s.substring(8, s.length - 1);
  }
  function getUnknownTag(object, tag) {
    if (/^HTML[A-Z].*Element$/.test(tag)) {
      var name = toStringFunction.call(object);
      if (name == "[object Object]") return null;
      return "HTMLElement";
    }
  }
  function getUnknownTagGenericBrowser(object, tag) {
    if (object instanceof HTMLElement) return "HTMLElement";
    return getUnknownTag(object, tag);
  }
  function prototypeForTag(tag) {
    if (typeof window == "undefined") return null;
    if (typeof window[tag] == "undefined") return null;
    var constructor = window[tag];
    if (typeof constructor != "function") return null;
    return constructor.prototype;
  }
  function discriminator(tag) { return null; }
  var isBrowser = typeof HTMLElement == "function";
  return {
    getTag: getTag,
    getUnknownTag: isBrowser ? getUnknownTagGenericBrowser : getUnknownTag,
    prototypeForTag: prototypeForTag,
    discriminator: discriminator };
}
B.I=function(getTagFallback) {
  return function(hooks) {
    if (typeof navigator != "object") return hooks;
    var userAgent = navigator.userAgent;
    if (typeof userAgent != "string") return hooks;
    if (userAgent.indexOf("DumpRenderTree") >= 0) return hooks;
    if (userAgent.indexOf("Chrome") >= 0) {
      function confirm(p) {
        return typeof window == "object" && window[p] && window[p].name == p;
      }
      if (confirm("Window") && confirm("HTMLElement")) return hooks;
    }
    hooks.getTag = getTagFallback;
  };
}
B.E=function(hooks) {
  if (typeof dartExperimentalFixupGetTag != "function") return hooks;
  hooks.getTag = dartExperimentalFixupGetTag(hooks.getTag);
}
B.H=function(hooks) {
  if (typeof navigator != "object") return hooks;
  var userAgent = navigator.userAgent;
  if (typeof userAgent != "string") return hooks;
  if (userAgent.indexOf("Firefox") == -1) return hooks;
  var getTag = hooks.getTag;
  var quickMap = {
    "BeforeUnloadEvent": "Event",
    "DataTransfer": "Clipboard",
    "GeoGeolocation": "Geolocation",
    "Location": "!Location",
    "WorkerMessageEvent": "MessageEvent",
    "XMLDocument": "!Document"};
  function getTagFirefox(o) {
    var tag = getTag(o);
    return quickMap[tag] || tag;
  }
  hooks.getTag = getTagFirefox;
}
B.G=function(hooks) {
  if (typeof navigator != "object") return hooks;
  var userAgent = navigator.userAgent;
  if (typeof userAgent != "string") return hooks;
  if (userAgent.indexOf("Trident/") == -1) return hooks;
  var getTag = hooks.getTag;
  var quickMap = {
    "BeforeUnloadEvent": "Event",
    "DataTransfer": "Clipboard",
    "HTMLDDElement": "HTMLElement",
    "HTMLDTElement": "HTMLElement",
    "HTMLPhraseElement": "HTMLElement",
    "Position": "Geoposition"
  };
  function getTagIE(o) {
    var tag = getTag(o);
    var newTag = quickMap[tag];
    if (newTag) return newTag;
    if (tag == "Object") {
      if (window.DataView && (o instanceof window.DataView)) return "DataView";
    }
    return tag;
  }
  function prototypeForTagIE(tag) {
    var constructor = window[tag];
    if (constructor == null) return null;
    return constructor.prototype;
  }
  hooks.getTag = getTagIE;
  hooks.prototypeForTag = prototypeForTagIE;
}
B.F=function(hooks) {
  var getTag = hooks.getTag;
  var prototypeForTag = hooks.prototypeForTag;
  function getTagFixed(o) {
    var tag = getTag(o);
    if (tag == "Document") {
      if (!!o.xmlVersion) return "!Document";
      return "!HTMLDocument";
    }
    return tag;
  }
  function prototypeForTagFixed(tag) {
    if (tag == "Document") return null;
    return prototypeForTag(tag);
  }
  hooks.getTag = getTagFixed;
  hooks.prototypeForTag = prototypeForTagFixed;
}
B.v=function(hooks) { return hooks; }

B.i=new A.da()
B.J=new A.cm()
B.o=new A.dp()
B.K=new A.cr()
B.q=new A.c8("")
B.d=new A.ah(0,"converged")
B.j=new A.ah(1,"iterationLimit")
B.k=new A.ah(2,"cancelled")
B.e=new A.ah(3,"numericalFailure")
B.L=new A.cc(64,16,30,1000,1e-8,1e-7,1e-10,1/0)
B.M=new A.a_(0,"targetReached")
B.w=new A.a_(1,"stationary")
B.N=new A.a_(2,"noProgress")
B.O=new A.a_(3,"iterationLimit")
B.P=new A.a_(4,"cancelled")
B.Q=new A.a_(5,"deadlineExceeded")
B.R=new A.a_(6,"numericalFailure")
B.S=new A.a_(7,"staleRevision")
B.T=new A.cd(100,1000,0.001,1e-8,1e-14,1e-14,1e-10,96,262144)
B.n=new A.ai(0,"satisfied")
B.p=new A.ai(1,"iterationLimit")
B.U=new A.ai(2,"cancelled")
B.l=new A.ai(4,"stalled")
B.c=new A.ai(5,"numericalFailure")
B.x=new A.ai(6,"staleRevision")
B.Y=new A.db(null)
B.Z=new A.dc(null)
B.ab=t([],u.u)
B.y=t([],u.t)
B.a1=new A.aE(0,0,0)
B.a0={}
B.a2=new A.ba(B.a0,0,A.bV("ba<c>"))
B.a3=A.ea("iM")
B.a4=A.ea("C")
B.a5=A.ea("eg")
B.a6=A.ea("r")
B.a7=new A.ay(0,0,0)
B.a8=new A.ay(0,0,1)
B.a9=new A.ay(0,1,0)
B.aa=new A.ay(1,0,0)})();(function staticFields(){$.dx=null
$.T=A.d([],A.bV("k<r>"))
$.eZ=null
$.dl=0
$.dm=A.i7()
$.eJ=null
$.eI=null
$.fx=null
$.fu=null
$.fC=null
$.dW=null
$.e1=null
$.ez=null
$.dD=A.d([],A.bV("k<f<r>?>"))})();(function lazyInitializers(){var t=hunkHelpers.lazyFinal
t($,"iO","fF",()=>A.dX("_$dart_dartClosure"))
t($,"iN","eE",()=>A.dX("_$dart_dartClosure_dartJSInterop"))
t($,"j3","fQ",()=>A.d([new J.cg()],A.bV("k<bz>")))
t($,"iS","fG",()=>A.ab(A.dt({
toString:function(){return"$receiver$"}})))
t($,"iT","fH",()=>A.ab(A.dt({$method$:null,
toString:function(){return"$receiver$"}})))
t($,"iU","fI",()=>A.ab(A.dt(null)))
t($,"iV","fJ",()=>A.ab(function(){var $argumentsExpr$="$arguments$"
try{null.$method$($argumentsExpr$)}catch(s){return s.message}}()))
t($,"iY","fM",()=>A.ab(A.dt(void 0)))
t($,"iZ","fN",()=>A.ab(function(){var $argumentsExpr$="$arguments$"
try{(void 0).$method$($argumentsExpr$)}catch(s){return s.message}}()))
t($,"iX","fL",()=>A.ab(A.f2(null)))
t($,"iW","fK",()=>A.ab(function(){try{null.$method$}catch(s){return s.message}}()))
t($,"j0","fP",()=>A.ab(A.f2(void 0)))
t($,"j_","fO",()=>A.ab(function(){try{(void 0).$method$}catch(s){return s.message}}()))
t($,"j2","eb",()=>A.fA(B.a6))
t($,"iR","eF",()=>{A.hf()
return $.dl})
t($,"j1","ag",()=>A.hd(0))})();(function nativeSupport(){!function(){var t=function(a){var n={}
n[a]=1
return Object.keys(hunkHelpers.convertToFastObject(n))[0]}
v.getIsolateTag=function(a){return t("___dart_"+a+v.isolateTag)}
var s="___dart_isolate_tags_"
var r=Object[s]||(Object[s]=Object.create(null))
var q="_ZxYxX"
for(var p=0;;p++){var o=t(q+"_"+p+"_")
if(!(o in r)){r[o]=1
v.isolateTag=o
break}}v.dispatchPropertyName=v.getIsolateTag("dispatch_record")}()
hunkHelpers.setOrUpdateInterceptorsByTag({ArrayBuffer:A.aV,SharedArrayBuffer:A.aV,ArrayBufferView:A.bv,Float64Array:A.br,Int32Array:A.bs})
hunkHelpers.setOrUpdateLeafTags({ArrayBuffer:true,SharedArrayBuffer:true,ArrayBufferView:false,Float64Array:true,Int32Array:true})
A.a0.$nativeSuperclassTag="ArrayBufferView"
A.bJ.$nativeSuperclassTag="ArrayBufferView"
A.bK.$nativeSuperclassTag="ArrayBufferView"
A.bt.$nativeSuperclassTag="ArrayBufferView"
A.bL.$nativeSuperclassTag="ArrayBufferView"
A.bM.$nativeSuperclassTag="ArrayBufferView"
A.bu.$nativeSuperclassTag="ArrayBufferView"})()
Function.prototype.$1=function(a){return this(a)}
Function.prototype.$2=function(a,b){return this(a,b)}
Function.prototype.$0=function(){return this()}
Function.prototype.$3=function(a,b,c){return this(a,b,c)}
Function.prototype.$4=function(a,b,c,d){return this(a,b,c,d)}
Function.prototype.$1$2=function(a,b){return this(a,b)}
Function.prototype.$1$1=function(a){return this(a)}
convertAllToFastObject(w)
convertToFastObject($);(function(a){if(typeof document==="undefined"){a(null)
return}if(typeof document.currentScript!="undefined"){a(document.currentScript)
return}var t=document.scripts
function onLoad(b){for(var r=0;r<t.length;++r){t[r].removeEventListener("load",onLoad,false)}a(b.target)}for(var s=0;s<t.length;++s){t[s].addEventListener("load",onLoad,false)}})(function(a){v.currentScript=a
var t=A.iD
if(typeof dartMainRunner==="function"){dartMainRunner(t,[])}else{t([])}})})()