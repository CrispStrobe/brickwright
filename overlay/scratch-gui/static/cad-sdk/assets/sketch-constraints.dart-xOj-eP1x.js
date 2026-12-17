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
if(a[b]!==t){A.iY(b)}a[b]=s}var r=a[b]
a[c]=function(){return r}
return r}}function makeConstList(a,b){if(b!=null)A.d(a,b)
a.$flags=7
return a}function convertToFastObject(a){function t(){}t.prototype=a
new t()
return a}function convertAllToFastObject(a){for(var t=0;t<a.length;++t){convertToFastObject(a[t])}}var y=0
function instanceTearOffGetter(a,b){var t=null
return a?function(c){if(t===null)t=A.eE(b)
return new t(c,this)}:function(){if(t===null)t=A.eE(b)
return new t(this,null)}}function staticTearOffGetter(a){var t=null
return function(){if(t===null)t=A.eE(a).prototype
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
eI(a,b,c,d){return{i:a,p:b,e:c,x:d}},
e2(a){var t,s,r,q,p,o="_$dart_js",n=a[v.dispatchPropertyName]
if(n==null)if($.eG==null){A.iM()
n=a[v.dispatchPropertyName]}if(n!=null){t=n.p
if(!1===t)return n.i
if(!0===t)return a
s=Object.getPrototypeOf(a)
if(t===s)return n.i
if(n.e===s)throw A.b(A.fc("Return interceptor for "+A.k(t(a,n))))}r=a.constructor
if(r==null)q=null
else{p=$.dC
if(p==null)p=$.dC=A.e1(o)
q=r[p]}if(q!=null)return q
q=A.iR(a)
if(q!=null)return q
if(typeof a=="function")return B.W
t=Object.getPrototypeOf(a)
if(t==null)return B.z
if(t===Object.prototype)return B.z
if(typeof r=="function"){p=$.dC
if(p==null)p=$.dC=A.e1(o)
Object.defineProperty(r,p,{value:B.t,enumerable:false,writable:true,configurable:true})
return B.t}return B.t},
f_(a,b){if(a<0||a>4294967295)throw A.b(A.ad(a,0,4294967295,"length",null))
return J.hk(new Array(a),b)},
f0(a,b){if(a<0)throw A.b(A.p("Length must be a non-negative integer: "+a))
return A.d(new Array(a),b.h("l<0>"))},
cm(a,b){if(a<0)throw A.b(A.p("Length must be a non-negative integer: "+a))
return A.d(new Array(a),b.h("l<0>"))},
hk(a,b){var t=A.d(a,b.h("l<0>"))
t.$flags=1
return t},
aO(a){if(typeof a=="number"){if(Math.floor(a)==a)return J.aT.prototype
return J.bp.prototype}if(typeof a=="string")return J.aE.prototype
if(a==null)return J.bo.prototype
if(typeof a=="boolean")return J.bn.prototype
if(Array.isArray(a))return J.l.prototype
if(typeof a!="object"){if(typeof a=="function")return J.a7.prototype
if(typeof a=="symbol")return J.aW.prototype
if(typeof a=="bigint")return J.aU.prototype
return a}if(a instanceof A.q)return a
return J.e2(a)},
cI(a){if(typeof a=="string")return J.aE.prototype
if(a==null)return a
if(Array.isArray(a))return J.l.prototype
if(typeof a!="object"){if(typeof a=="function")return J.a7.prototype
if(typeof a=="symbol")return J.aW.prototype
if(typeof a=="bigint")return J.aU.prototype
return a}if(a instanceof A.q)return a
return J.e2(a)},
ak(a){if(a==null)return a
if(Array.isArray(a))return J.l.prototype
if(typeof a!="object"){if(typeof a=="function")return J.a7.prototype
if(typeof a=="symbol")return J.aW.prototype
if(typeof a=="bigint")return J.aU.prototype
return a}if(a instanceof A.q)return a
return J.e2(a)},
iF(a){if(typeof a=="number"){if(Math.floor(a)==a)return J.aT.prototype
return J.bp.prototype}if(a==null)return a
if(!(a instanceof A.q))return J.au.prototype
return a},
iG(a){if(typeof a=="number")return J.aD.prototype
if(a==null)return a
if(!(a instanceof A.q))return J.au.prototype
return a},
iH(a){if(typeof a=="number")return J.aD.prototype
if(typeof a=="string")return J.aE.prototype
if(a==null)return a
if(!(a instanceof A.q))return J.au.prototype
return a},
iI(a){if(a==null)return a
if(typeof a!="object"){if(typeof a=="function")return J.a7.prototype
if(typeof a=="symbol")return J.aW.prototype
if(typeof a=="bigint")return J.aU.prototype
return a}if(a instanceof A.q)return a
return J.e2(a)},
am(a,b){if(a==null)return b==null
if(typeof a!="object")return b!=null&&a===b
return J.aO(a).O(a,b)},
eN(a,b){if(typeof a=="number"&&typeof b=="number")return a*b
return J.iH(a).l(a,b)},
cJ(a,b){if(typeof a=="number"&&typeof b=="number")return a-b
return J.iG(a).u(a,b)},
c(a,b){if(typeof b==="number")if(Array.isArray(a)||typeof a=="string"||A.iQ(a,a[v.dispatchPropertyName]))if(b>>>0===b&&b<a.length)return a[b]
return J.cI(a).j(a,b)},
ek(a,b,c){return J.ak(a).n(a,b,c)},
eO(a){if(typeof a==="number")return Math.abs(a)
return J.iF(a).aV(a)},
an(a,b){return J.ak(a).k(a,b)},
eP(a,b){return J.ak(a).J(a,b)},
h1(a,b,c,d){return J.iI(a).U(a,b,c,d)},
h2(a,b,c,d){return J.ak(a).a4(a,b,c,d)},
U(a){return J.aO(a).gA(a)},
h3(a){return J.cI(a).gH(a)},
h4(a){return J.ak(a).gb0(a)},
b9(a){return J.ak(a).gv(a)},
A(a){return J.cI(a).gm(a)},
h5(a){return J.aO(a).gM(a)},
el(a,b){return J.ak(a).aY(a,b)},
h6(a,b,c){return J.ak(a).b1(a,b,c)},
h7(a,b){return J.ak(a).ba(a,b)},
h8(a,b){return J.ak(a).b5(a,b)},
c0(a){return J.aO(a).i(a)},
ck:function ck(){},
bn:function bn(){},
bo:function bo(){},
bq:function bq(){},
aq:function aq(){},
cq:function cq(){},
au:function au(){},
a7:function a7(){},
aU:function aU(){},
aW:function aW(){},
l:function l(a){this.$ti=a},
cl:function cl(){},
de:function de(a){this.$ti=a},
aA:function aA(a,b,c){var _=this
_.a=a
_.b=b
_.c=0
_.d=null
_.$ti=c},
aD:function aD(){},
aT:function aT(){},
bp:function bp(){},
aE:function aE(){}},A={eq:function eq(){},
f2(a){return new A.aX("Field '"+a+"' has been assigned during initialization.")},
hm(a){return new A.aX("Field '"+a+"' has not been initialized.")},
hl(a){return new A.aX("Field '"+a+"' has already been initialized.")},
at(a,b){a=a+b&536870911
a=a+((a&524287)<<10)&536870911
return a^a>>>6},
eu(a){a=a+((a&67108863)<<3)&536870911
a^=a>>>11
return a+((a&16383)<<15)&536870911},
dZ(a,b,c){return a},
eH(a){var t,s
for(t=$.T.length,s=0;s<t;++s)if(a===$.T[s])return!0
return!1},
cw(a,b,c,d){A.ds(b,"start")
if(c!=null){A.ds(c,"end")
if(b>c)A.a1(A.ad(b,0,c,"start",null))}return new A.bI(a,b,c,d.h("bI<0>"))},
dd(){return new A.bH("No element")},
aX:function aX(a){this.a=a},
dt:function dt(){},
bg:function bg(){},
Q:function Q(){},
bI:function bI(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.$ti=d},
a9:function a9(a,b,c){var _=this
_.a=a
_.b=b
_.c=0
_.d=null
_.$ti=c},
ac:function ac(a,b,c){this.a=a
this.b=b
this.$ti=c},
ag:function ag(a,b,c){this.a=a
this.b=b
this.$ti=c},
bM:function bM(a,b,c){this.a=a
this.b=b
this.$ti=c},
X:function X(){},
eV(a,b,c){var t,s,r,q,p,o,n,m=A.r(a),l=A.bw(new A.P(a,m.h("P<1>")),!0,b),k=l.length,j=0
for(;;){if(!(j<k)){t=!0
break}s=l[j]
if(typeof s!="string"||"__proto__"===s){t=!1
break}++j}if(t){r={}
for(q=0,j=0;j<l.length;l.length===k||(0,A.j)(l),++j,q=p){s=l[j]
c.a(a.j(0,s))
p=q+1
r[s]=q}o=A.bw(new A.Y(a,m.h("Y<2>")),!0,c)
n=new A.bd(r,o,b.h("@<0>").C(c).h("bd<1,2>"))
n.$keys=l
return n}return new A.bb(A.ho(a,b,c),b.h("@<0>").C(c).h("bb<1,2>"))},
eW(){throw A.b(A.cA("Cannot modify constant Set"))},
fP(a){var t=A.fO(a)
if(t!=null)return t
return"minified:"+a},
iQ(a,b){var t
if(b!=null){t=b.x
if(t!=null)return t}return u.da.b(a)},
k(a){var t
if(typeof a=="string")return a
if(typeof a=="number"){if(a!==0)return""+a}else if(!0===a)return"true"
else if(!1===a)return"false"
else if(a==null)return"null"
t=J.c0(a)
return t},
cr(a){var t,s=$.f7
if(s==null)s=$.f7=Symbol("identityHashCode")
t=a[s]
if(t==null){t=Math.random()*0x3fffffff|0
a[s]=t}return t},
hs(a,b){var t,s=/^\s*[+-]?((0x[a-f0-9]+)|(\d+)|([a-z0-9]+))\s*$/i.exec(a)
if(s==null)return null
if(3>=s.length)return A.a(s,3)
t=s[3]
if(t!=null)return parseInt(a,10)
if(s[2]!=null)return parseInt(a,16)
return null},
cs(a){var t,s,r,q
if(a instanceof A.q)return A.J(A.E(a),null)
t=J.aO(a)
if(t===B.V||t===B.X||u.cr.b(a)){s=B.u(a)
if(s!=="Object"&&s!=="")return s
r=a.constructor
if(typeof r=="function"){q=r.name
if(typeof q=="string"&&q!=="Object"&&q!=="")return q}}return A.J(A.E(a),null)},
f8(a){var t,s,r
if(a==null||typeof a=="number"||A.eB(a))return J.c0(a)
if(typeof a=="string")return JSON.stringify(a)
if(a instanceof A.H)return a.i(0)
if(a instanceof A.aK)return a.aT(!0)
t=$.h0()
for(s=0;s<1;++s){r=t[s].cg(a)
if(r!=null)return r}return"Instance of '"+A.cs(a)+"'"},
hq(){return Date.now()},
hr(){var t,s
if($.dq!==0)return
$.dq=1000
if(typeof window=="undefined")return
t=window
if(t==null)return
if(!!t.dartUseDateNowForTicks)return
s=t.performance
if(s==null)return
if(typeof s.now!="function")return
$.dq=1e6
$.dr=new A.dp(s)},
D(a){var t
if(a<=65535)return String.fromCharCode(a)
if(a<=1114111){t=a-65536
return String.fromCharCode((B.f.aS(t,10)|55296)>>>0,t&1023|56320)}throw A.b(A.ad(a,0,1114111,null,null))},
a0(a){throw A.b(A.fG(a))},
a(a,b){if(a==null)J.A(a)
throw A.b(A.cH(a,b))},
cH(a,b){var t,s="index"
if(!A.fB(b))return new A.a5(!0,b,s,null)
t=A.m(J.A(a))
if(b<0||b>=t)return A.en(b,t,a,s)
return A.ht(b,s)},
iC(a,b,c){if(a>c)return A.ad(a,0,c,"start",null)
if(b!=null)if(b<a||b>c)return A.ad(b,a,c,"end",null)
return new A.a5(!0,b,"end",null)},
fG(a){return new A.a5(!0,a,null,null)},
b(a){return A.y(a,new Error())},
y(a,b){var t
if(a==null)a=new A.bJ()
b.dartException=a
t=A.j_
if("defineProperty" in Object){Object.defineProperty(b,"message",{get:t})
b.name=""}else b.toString=t
return b},
j_(){return J.c0(this.dartException)},
a1(a,b){throw A.y(a,b==null?new Error():b)},
n(a,b,c){var t
if(b==null)b=0
if(c==null)c=0
t=Error()
A.a1(A.hZ(a,b,c),t)},
hZ(a,b,c){var t,s,r,q,p,o,n,m,l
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
return new A.bL("'"+t+"': Cannot "+p+" "+m+l+o)},
j(a){throw A.b(A.N(a))},
af(a){var t,s,r,q,p,o
a=A.iW(a.replace(String({}),"$receiver$"))
t=a.match(/\\\$[a-zA-Z]+\\\$/g)
if(t==null)t=A.d([],u.s)
s=t.indexOf("\\$arguments\\$")
r=t.indexOf("\\$argumentsExpr\\$")
q=t.indexOf("\\$expr\\$")
p=t.indexOf("\\$method\\$")
o=t.indexOf("\\$receiver\\$")
return new A.dw(a.replace(new RegExp("\\\\\\$arguments\\\\\\$","g"),"((?:x|[^x])*)").replace(new RegExp("\\\\\\$argumentsExpr\\\\\\$","g"),"((?:x|[^x])*)").replace(new RegExp("\\\\\\$expr\\\\\\$","g"),"((?:x|[^x])*)").replace(new RegExp("\\\\\\$method\\\\\\$","g"),"((?:x|[^x])*)").replace(new RegExp("\\\\\\$receiver\\\\\\$","g"),"((?:x|[^x])*)"),s,r,q,p,o)},
dx(a){return function($expr$){var $argumentsExpr$="$arguments$"
try{$expr$.$method$($argumentsExpr$)}catch(t){return t.message}}(a)},
fb(a){return function($expr$){try{$expr$.$method$}catch(t){return t.message}}(a)},
er(a,b){var t=b==null,s=t?null:b.method
return new A.cn(a,s,t?null:b.receiver)},
eK(a){if(a==null)return new A.dn(a)
if(typeof a!=="object")return a
if("dartException" in a)return A.aQ(a,a.dartException)
return A.iw(a)},
aQ(a,b){if(u.C.b(b))if(b.$thrownJsError==null)b.$thrownJsError=a
return b},
iw(a){var t,s,r,q,p,o,n,m,l,k,j,i,h
if(!("message" in a))return a
t=a.message
if("number" in a&&typeof a.number=="number"){s=a.number
r=s&65535
if((B.f.aS(s,16)&8191)===10)switch(r){case 438:return A.aQ(a,A.er(A.k(t)+" (Error "+r+")",null))
case 445:case 5007:A.k(t)
return A.aQ(a,new A.bD())}}if(a instanceof TypeError){q=$.fR()
p=$.fS()
o=$.fT()
n=$.fU()
m=$.fX()
l=$.fY()
k=$.fW()
$.fV()
j=$.h_()
i=$.fZ()
h=q.L(t)
if(h!=null)return A.aQ(a,A.er(A.ah(t),h))
else{h=p.L(t)
if(h!=null){h.method="call"
return A.aQ(a,A.er(A.ah(t),h))}else if(o.L(t)!=null||n.L(t)!=null||m.L(t)!=null||l.L(t)!=null||k.L(t)!=null||n.L(t)!=null||j.L(t)!=null||i.L(t)!=null){A.ah(t)
return A.aQ(a,new A.bD())}}return A.aQ(a,new A.cz(typeof t=="string"?t:""))}if(a instanceof RangeError){if(typeof t=="string"&&t.indexOf("call stack")!==-1)return new A.bG()
t=function(b){try{return String(b)}catch(g){}return null}(a)
return A.aQ(a,new A.a5(!1,null,null,typeof t=="string"?t.replace(/^RangeError:\s*/,""):t))}if(typeof InternalError=="function"&&a instanceof InternalError)if(typeof t=="string"&&t==="too much recursion")return new A.bG()
return a},
fL(a){if(a==null)return J.U(a)
if(typeof a=="object")return A.cr(a)
return J.U(a)},
iE(a,b){var t,s,r,q=a.length
for(t=0;t<q;t=r){s=t+1
r=s+1
b.n(0,a[t],a[s])}return b},
i7(a,b,c,d,e,f){u.Z.a(a)
switch(A.m(b)){case 0:return a.$0()
case 1:return a.$1(c)
case 2:return a.$2(c,d)
case 3:return a.$3(c,d,e)
case 4:return a.$4(c,d,e,f)}throw A.b(new A.dB("Unsupported number of arguments for wrapped closure"))},
iy(a,b){var t=a.$identity
if(!!t)return t
t=A.iz(a,b)
a.$identity=t
return t},
iz(a,b){var t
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
return function(c,d,e){return function(f,g,h,i){return e(c,d,f,g,h,i)}}(a,b,A.i7)},
hf(a1){var t,s,r,q,p,o,n,m,l,k,j=a1.co,i=a1.iS,h=a1.iI,g=a1.nDA,f=a1.aI,e=a1.fs,d=a1.cs,c=e[0],b=d[0],a=j[c],a0=a1.fT
a0.toString
t=i?Object.create(new A.cv().constructor.prototype):Object.create(new A.aR(null,null).constructor.prototype)
t.$initialize=t.constructor
s=i?function static_tear_off(){this.$initialize()}:function tear_off(a2,a3){this.$initialize(a2,a3)}
t.constructor=s
s.prototype=t
t.$_name=c
t.$_target=a
r=!i
if(r)q=A.eU(c,a,h,g)
else{t.$static_name=c
q=a}t.$S=A.hb(a0,i,h)
t[b]=q
for(p=q,o=1;o<e.length;++o){n=e[o]
if(typeof n=="string"){m=j[n]
l=n
n=m}else l=""
k=d[o]
if(k!=null){if(r)n=A.eU(l,n,h,g)
t[k]=n}if(o===f)p=n}t.$C=p
t.$R=a1.rC
t.$D=a1.dV
return s},
hb(a,b,c){if(typeof a=="number")return a
if(typeof a=="string"){if(b)throw A.b("Cannot compute signature for static tearoff.")
return function(d,e){return function(){return e(this,d)}}(a,A.h9)}throw A.b("Error in functionType of tearoff")},
hc(a,b,c,d){var t=A.eT
switch(b?-1:a){case 0:return function(e,f){return function(){return f(this)[e]()}}(c,t)
case 1:return function(e,f){return function(g){return f(this)[e](g)}}(c,t)
case 2:return function(e,f){return function(g,h){return f(this)[e](g,h)}}(c,t)
case 3:return function(e,f){return function(g,h,i){return f(this)[e](g,h,i)}}(c,t)
case 4:return function(e,f){return function(g,h,i,j){return f(this)[e](g,h,i,j)}}(c,t)
case 5:return function(e,f){return function(g,h,i,j,k){return f(this)[e](g,h,i,j,k)}}(c,t)
default:return function(e,f){return function(){return e.apply(f(this),arguments)}}(d,t)}},
eU(a,b,c,d){if(c)return A.he(a,b,d)
return A.hc(b.length,d,a,b)},
hd(a,b,c,d){var t=A.eT,s=A.ha
switch(b?-1:a){case 0:throw A.b(new A.ct("Intercepted function with no arguments."))
case 1:return function(e,f,g){return function(){return f(this)[e](g(this))}}(c,s,t)
case 2:return function(e,f,g){return function(h){return f(this)[e](g(this),h)}}(c,s,t)
case 3:return function(e,f,g){return function(h,i){return f(this)[e](g(this),h,i)}}(c,s,t)
case 4:return function(e,f,g){return function(h,i,j){return f(this)[e](g(this),h,i,j)}}(c,s,t)
case 5:return function(e,f,g){return function(h,i,j,k){return f(this)[e](g(this),h,i,j,k)}}(c,s,t)
case 6:return function(e,f,g){return function(h,i,j,k,l){return f(this)[e](g(this),h,i,j,k,l)}}(c,s,t)
default:return function(e,f,g){return function(){var r=[g(this)]
Array.prototype.push.apply(r,arguments)
return e.apply(f(this),r)}}(d,s,t)}},
he(a,b,c){var t,s
if($.eR==null)$.eR=A.eQ("interceptor")
if($.eS==null)$.eS=A.eQ("receiver")
t=b.length
s=A.hd(t,c,a,b)
return s},
eE(a){return A.hf(a)},
h9(a,b){return A.bX(v.typeUniverse,A.E(a.a),b)},
eT(a){return a.a},
ha(a){return a.b},
eQ(a){var t,s,r,q=new A.aR("receiver","interceptor"),p=Object.getOwnPropertyNames(q)
p.$flags=1
t=p
for(p=t.length,s=0;s<p;++s){r=t[s]
if(q[r]===a)return r}throw A.b(A.p("Field name "+a+" not found."))},
e1(a){return v.getIsolateTag(a)},
iR(a){var t,s,r,q,p,o=A.ah($.fI.$1(a)),n=$.e0[o]
if(n!=null){Object.defineProperty(a,v.dispatchPropertyName,{value:n,enumerable:false,writable:true,configurable:true})
return n.i}t=$.e6[o]
if(t!=null)return t
s=v.interceptorsByTag[o]
if(s==null){r=A.fu($.fF.$2(a,o))
if(r!=null){n=$.e0[r]
if(n!=null){Object.defineProperty(a,v.dispatchPropertyName,{value:n,enumerable:false,writable:true,configurable:true})
return n.i}t=$.e6[r]
if(t!=null)return t
s=v.interceptorsByTag[r]
o=r}}if(s==null)return null
t=s.prototype
q=o[0]
if(q==="!"){n=A.e8(t)
$.e0[o]=n
Object.defineProperty(a,v.dispatchPropertyName,{value:n,enumerable:false,writable:true,configurable:true})
return n.i}if(q==="~"){$.e6[o]=t
return t}if(q==="-"){p=A.e8(t)
Object.defineProperty(Object.getPrototypeOf(a),v.dispatchPropertyName,{value:p,enumerable:false,writable:true,configurable:true})
return p.i}if(q==="+")return A.fM(a,t)
if(q==="*")throw A.b(A.fc(o))
if(v.leafTags[o]===true){p=A.e8(t)
Object.defineProperty(Object.getPrototypeOf(a),v.dispatchPropertyName,{value:p,enumerable:false,writable:true,configurable:true})
return p.i}else return A.fM(a,t)},
fM(a,b){var t=Object.getPrototypeOf(a)
Object.defineProperty(t,v.dispatchPropertyName,{value:J.eI(b,t,null,null),enumerable:false,writable:true,configurable:true})
return b},
e8(a){return J.eI(a,!1,null,!!a.$iaV)},
iT(a,b,c){var t=b.prototype
if(v.leafTags[a]===true)return A.e8(t)
else return J.eI(t,c,null,null)},
iM(){if(!0===$.eG)return
$.eG=!0
A.iN()},
iN(){var t,s,r,q,p,o,n,m
$.e0=Object.create(null)
$.e6=Object.create(null)
A.iL()
t=v.interceptorsByTag
s=Object.getOwnPropertyNames(t)
if(typeof window!="undefined"){window
r=function(){}
for(q=0;q<s.length;++q){p=s[q]
o=$.fN.$1(p)
if(o!=null){n=A.iT(p,t[p],o)
if(n!=null){Object.defineProperty(o,v.dispatchPropertyName,{value:n,enumerable:false,writable:true,configurable:true})
r.prototype=o}}}}for(q=0;q<s.length;++q){p=s[q]
if(/^[A-Za-z_]/.test(p)){m=t[p]
t["!"+p]=m
t["~"+p]=m
t["-"+p]=m
t["+"+p]=m
t["*"+p]=m}}},
iL(){var t,s,r,q,p,o,n=B.D()
n=A.b6(B.E,A.b6(B.F,A.b6(B.v,A.b6(B.v,A.b6(B.G,A.b6(B.H,A.b6(B.I(B.u),n)))))))
if(typeof dartNativeDispatchHooksTransformer!="undefined"){t=dartNativeDispatchHooksTransformer
if(typeof t=="function")t=[t]
if(Array.isArray(t))for(s=0;s<t.length;++s){r=t[s]
if(typeof r=="function")n=r(n)||n}}q=n.getTag
p=n.getUnknownTag
o=n.prototypeForTag
$.fI=new A.e3(q)
$.fF=new A.e4(p)
$.fN=new A.e5(o)},
b6(a,b){return a(b)||b},
iB(a,b){var t=b.length,s=v.rttc[""+t+";"+a]
if(s==null)return null
if(t===0)return s
if(t===s.length)return s.apply(null,b)
return s(b)},
iW(a){if(/[[\]{}()*+?.\\^$|]/.test(a))return a.replace(/[[\]{}()*+?.\\^$|]/g,"\\$&")
return a},
aL:function aL(a,b,c){this.a=a
this.b=b
this.c=c},
bb:function bb(a,b){this.a=a
this.$ti=b},
ba:function ba(){},
bd:function bd(a,b,c){this.a=a
this.b=b
this.$ti=c},
bN:function bN(a,b,c){var _=this
_.a=a
_.b=b
_.c=0
_.d=null
_.$ti=c},
bc:function bc(){},
be:function be(a,b,c){this.a=a
this.b=b
this.$ti=c},
cj:function cj(){},
aS:function aS(a,b){this.a=a
this.$ti=b},
dp:function dp(a){this.a=a},
bF:function bF(){},
dw:function dw(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
bD:function bD(){},
cn:function cn(a,b,c){this.a=a
this.b=b
this.c=c},
cz:function cz(a){this.a=a},
dn:function dn(a){this.a=a},
H:function H(){},
c4:function c4(){},
c5:function c5(){},
cx:function cx(){},
cv:function cv(){},
aR:function aR(a,b){this.a=a
this.b=b},
ct:function ct(a){this.a=a},
a8:function a8(a){var _=this
_.a=0
_.f=_.e=_.d=_.c=_.b=null
_.r=0
_.$ti=a},
di:function di(a,b){this.a=a
this.b=b
this.c=null},
P:function P(a,b){this.a=a
this.$ti=b},
bs:function bs(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=null
_.$ti=d},
Y:function Y(a,b){this.a=a
this.$ti=b},
bt:function bt(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=null
_.$ti=d},
e3:function e3(a){this.a=a},
e4:function e4(a){this.a=a},
e5:function e5(a){this.a=a},
aK:function aK(){},
b2:function b2(){},
G(a){return a},
hp(a){return new Float64Array(a)},
ey(a,b,c){if(a>>>0!==a||a>=c)throw A.b(A.cH(b,a))},
hX(a,b,c){var t
if(!(a>>>0!==a))t=b>>>0!==b||a>b||b>c
else t=!0
if(t)throw A.b(A.iC(a,b,c))
return b},
b_:function b_(){},
bB:function bB(){},
a3:function a3(){},
bz:function bz(){},
bA:function bA(){},
bx:function bx(){},
by:function by(){},
bO:function bO(){},
bP:function bP(){},
bQ:function bQ(){},
bR:function bR(){},
et(a,b){var t=b.c
return t==null?b.c=A.bV(a,"eY",[b.x]):t},
f9(a){var t=a.w
if(t===6||t===7)return A.f9(a.x)
return t===11||t===12},
hu(a){return a.as},
c_(a){return A.dR(v.typeUniverse,a,!1)},
iP(a,b){var t,s,r,q,p
if(a==null)return null
t=b.y
s=a.Q
if(s==null)s=a.Q=new Map()
r=b.as
q=s.get(r)
if(q!=null)return q
p=A.az(v.typeUniverse,a.x,t,0)
s.set(r,p)
return p},
az(a0,a1,a2,a3){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a=a1.w
switch(a){case 5:case 1:case 2:case 3:case 4:return a1
case 6:t=a1.x
s=A.az(a0,t,a2,a3)
if(s===t)return a1
return A.fl(a0,s,!0)
case 7:t=a1.x
s=A.az(a0,t,a2,a3)
if(s===t)return a1
return A.fk(a0,s,!0)
case 8:r=a1.y
q=A.b5(a0,r,a2,a3)
if(q===r)return a1
return A.bV(a0,a1.x,q)
case 9:p=a1.x
o=A.az(a0,p,a2,a3)
n=a1.y
m=A.b5(a0,n,a2,a3)
if(o===p&&m===n)return a1
return A.ew(a0,o,m)
case 10:l=a1.x
k=a1.y
j=A.b5(a0,k,a2,a3)
if(j===k)return a1
return A.fm(a0,l,j)
case 11:i=a1.x
h=A.az(a0,i,a2,a3)
g=a1.y
f=A.it(a0,g,a2,a3)
if(h===i&&f===g)return a1
return A.fj(a0,h,f)
case 12:e=a1.y
a3+=e.length
d=A.b5(a0,e,a2,a3)
p=a1.x
o=A.az(a0,p,a2,a3)
if(d===e&&o===p)return a1
return A.ex(a0,o,d,!0)
case 13:c=a1.x
if(c<a3)return a1
b=a2[c-a3]
if(b==null)return a1
return b
default:throw A.b(A.c3("Attempted to substitute unexpected RTI kind "+a))}},
b5(a,b,c,d){var t,s,r,q,p=b.length,o=A.dS(p)
for(t=!1,s=0;s<p;++s){r=b[s]
q=A.az(a,r,c,d)
if(q!==r)t=!0
o[s]=q}return t?o:b},
iu(a,b,c,d){var t,s,r,q,p,o,n=b.length,m=A.dS(n)
for(t=!1,s=0;s<n;s+=3){r=b[s]
q=b[s+1]
p=b[s+2]
o=A.az(a,p,c,d)
if(o!==p)t=!0
m.splice(s,3,r,q,o)}return t?m:b},
it(a,b,c,d){var t,s=b.a,r=A.b5(a,s,c,d),q=b.b,p=A.b5(a,q,c,d),o=b.c,n=A.iu(a,o,c,d)
if(r===s&&p===q&&n===o)return b
t=new A.cC()
t.a=r
t.b=p
t.c=n
return t},
d(a,b){a[v.arrayRti]=b
return a},
e_(a){var t=a.$S
if(t!=null){if(typeof t=="number")return A.iK(t)
return a.$S()}return null},
iO(a,b){var t
if(A.f9(b))if(a instanceof A.H){t=A.e_(a)
if(t!=null)return t}return A.E(a)},
E(a){if(a instanceof A.q)return A.r(a)
if(Array.isArray(a))return A.x(a)
return A.eA(J.aO(a))},
x(a){var t=a[v.arrayRti],s=u.b
if(t==null)return s
if(t.constructor!==s.constructor)return s
return t},
r(a){var t=a.$ti
return t!=null?t:A.eA(a)},
eA(a){var t=a.constructor,s=t.$ccache
if(s!=null)return s
return A.i6(a,t)},
i6(a,b){var t=a instanceof A.H?Object.getPrototypeOf(Object.getPrototypeOf(a)).constructor:b,s=A.hO(v.typeUniverse,t.name)
b.$ccache=s
return s},
iK(a){var t,s=v.types,r=s[a]
if(typeof r=="string"){t=A.dR(v.typeUniverse,r,!1)
s[a]=t
return t}return r},
iJ(a){return A.aj(A.r(a))},
eF(a){var t=A.e_(a)
return A.aj(t==null?A.E(a):t)},
eD(a){var t
if(a instanceof A.aK)return A.iD(a.$r,a.aK())
t=a instanceof A.H?A.e_(a):null
if(t!=null)return t
if(u.R.b(a))return J.h5(a).a
if(Array.isArray(a))return A.x(a)
return A.E(a)},
aj(a){var t=a.r
return t==null?a.r=new A.dQ(a):t},
iD(a,b){var t,s,r=b,q=r.length
if(q===0)return u.cD
if(0>=q)return A.a(r,0)
t=A.bX(v.typeUniverse,A.eD(r[0]),"@<0>")
for(s=1;s<q;++s){if(!(s<r.length))return A.a(r,s)
t=A.fo(v.typeUniverse,t,A.eD(r[s]))}return A.bX(v.typeUniverse,t,a)},
ei(a){return A.aj(A.dR(v.typeUniverse,a,!1))},
i5(a){var t=this
t.b=A.is(t)
return t.b(a)},
is(a){var t,s,r,q,p
if(a===u.K)return A.id
if(A.aP(a))return A.ii
t=a.w
if(t===6)return A.i3
if(t===1)return A.fD
if(t===7)return A.i8
s=A.iq(a)
if(s!=null)return s
if(t===8){r=a.x
if(a.y.every(A.aP)){a.f="$i"+r
if(r==="h")return A.ib
if(a===u.m)return A.ia
return A.ih}}else if(t===10){q=A.iB(a.x,a.y)
p=q==null?A.fD:q
return p==null?A.ft(p):p}return A.i1},
iq(a){if(a.w===8){if(a===u.S)return A.fB
if(a===u.i||a===u.H)return A.ic
if(a===u.N)return A.ig
if(a===u.y)return A.eB}return null},
i4(a){var t=this,s=A.i0
if(A.aP(t))s=A.hV
else if(t===u.K)s=A.ft
else if(A.b7(t)){s=A.i2
if(t===u.a3)s=A.hS
else if(t===u.aD)s=A.fu
else if(t===u.cG)s=A.hQ
else if(t===u.ae)s=A.fs
else if(t===u.I)s=A.hR
else if(t===u.aQ)s=A.hU}else if(t===u.S)s=A.m
else if(t===u.N)s=A.ah
else if(t===u.y)s=A.fr
else if(t===u.H)s=A.a_
else if(t===u.i)s=A.ay
else if(t===u.m)s=A.hT
t.a=s
return t.a(a)},
i1(a){var t=this
if(a==null)return A.b7(t)
return A.fJ(v.typeUniverse,A.iO(a,t),t)},
i3(a){if(a==null)return!0
return this.x.b(a)},
ih(a){var t,s=this
if(a==null)return A.b7(s)
t=s.f
if(a instanceof A.q)return!!a[t]
return!!J.aO(a)[t]},
ib(a){var t,s=this
if(a==null)return A.b7(s)
if(typeof a!="object")return!1
if(Array.isArray(a))return!0
t=s.f
if(a instanceof A.q)return!!a[t]
return!!J.aO(a)[t]},
ia(a){var t=this
if(a==null)return!1
if(typeof a=="object"){if(a instanceof A.q)return!!a[t.f]
return!0}if(typeof a=="function")return!0
return!1},
fC(a){if(typeof a=="object"){if(a instanceof A.q)return u.m.b(a)
return!0}if(typeof a=="function")return!0
return!1},
i0(a){var t=this
if(a==null){if(A.b7(t))return a}else if(t.b(a))return a
throw A.y(A.fx(a,t),new Error())},
i2(a){var t=this
if(a==null||t.b(a))return a
throw A.y(A.fx(a,t),new Error())},
fx(a,b){return new A.b3("TypeError: "+A.fd(a,A.J(b,null)))},
ix(a,b,c,d){if(A.fJ(v.typeUniverse,a,b))return a
throw A.y(A.hG("The type argument '"+A.J(a,null)+"' is not a subtype of the type variable bound '"+A.J(b,null)+"' of type variable '"+c+"' in '"+d+"'."),new Error())},
fd(a,b){return A.cb(a)+": type '"+A.J(A.eD(a),null)+"' is not a subtype of type '"+b+"'"},
hG(a){return new A.b3("TypeError: "+a)},
V(a,b){return new A.b3("TypeError: "+A.fd(a,b))},
i8(a){var t=this
return t.x.b(a)||A.et(v.typeUniverse,t).b(a)},
id(a){return a!=null},
ft(a){if(a!=null)return a
throw A.y(A.V(a,"Object"),new Error())},
ii(a){return!0},
hV(a){return a},
fD(a){return!1},
eB(a){return!0===a||!1===a},
fr(a){if(!0===a)return!0
if(!1===a)return!1
throw A.y(A.V(a,"bool"),new Error())},
hQ(a){if(!0===a)return!0
if(!1===a)return!1
if(a==null)return a
throw A.y(A.V(a,"bool?"),new Error())},
ay(a){if(typeof a=="number")return a
throw A.y(A.V(a,"double"),new Error())},
hR(a){if(typeof a=="number")return a
if(a==null)return a
throw A.y(A.V(a,"double?"),new Error())},
fB(a){return typeof a=="number"&&Math.floor(a)===a},
m(a){if(typeof a=="number"&&Math.floor(a)===a)return a
throw A.y(A.V(a,"int"),new Error())},
hS(a){if(typeof a=="number"&&Math.floor(a)===a)return a
if(a==null)return a
throw A.y(A.V(a,"int?"),new Error())},
ic(a){return typeof a=="number"},
a_(a){if(typeof a=="number")return a
throw A.y(A.V(a,"num"),new Error())},
fs(a){if(typeof a=="number")return a
if(a==null)return a
throw A.y(A.V(a,"num?"),new Error())},
ig(a){return typeof a=="string"},
ah(a){if(typeof a=="string")return a
throw A.y(A.V(a,"String"),new Error())},
fu(a){if(typeof a=="string")return a
if(a==null)return a
throw A.y(A.V(a,"String?"),new Error())},
hT(a){if(A.fC(a))return a
throw A.y(A.V(a,"JSObject"),new Error())},
hU(a){if(a==null)return a
if(A.fC(a))return a
throw A.y(A.V(a,"JSObject?"),new Error())},
fE(a,b){var t,s,r
for(t="",s="",r=0;r<a.length;++r,s=", ")t+=s+A.J(a[r],b)
return t},
io(a,b){var t,s,r,q,p,o,n=a.x,m=a.y
if(""===n)return"("+A.fE(m,b)+")"
t=m.length
s=n.split(",")
r=s.length-t
for(q="(",p="",o=0;o<t;++o,p=", "){q+=p
if(r===0)q+="{"
q+=A.J(m[o],b)
if(r>=0)q+=" "+s[r];++r}return q+"})"},
fz(a2,a3,a4){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0=", ",a1=null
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
if(m===8){q=A.iv(a.x)
p=a.y
return p.length>0?q+("<"+A.fE(p,b)+">"):q}if(m===10)return A.io(a,b)
if(m===11)return A.fz(a,b,null)
if(m===12)return A.fz(a.x,b,a.y)
if(m===13){o=a.x
n=b.length
o=n-1-o
if(!(o>=0&&o<n))return A.a(b,o)
return b[o]}return"?"},
iv(a){var t=A.fO(a)
if(t!=null)return t
return"minified:"+a},
hP(a,b){var t=a.tR[b]
while(typeof t=="string")t=a.tR[t]
return t},
hO(a,b){var t,s,r,q,p,o=a.eT,n=o[b]
if(n==null)return A.dR(a,b,!1)
else if(typeof n=="number"){t=n
s=A.bW(a,5,"#")
r=A.dS(t)
for(q=0;q<t;++q)r[q]=s
p=A.bV(a,b,r)
o[b]=p
return p}else return n},
hN(a,b){return A.fp(a.tR,b)},
hM(a,b){return A.fp(a.eT,b)},
dR(a,b,c){var t,s=a.eC,r=s.get(b)
if(r!=null)return r
t=A.fn(a,null,b,!1)
s.set(b,t)
return t},
bX(a,b,c){var t,s,r=b.z
if(r==null)r=b.z=new Map()
t=r.get(c)
if(t!=null)return t
s=A.fn(a,b,c,!0)
r.set(c,s)
return s},
fo(a,b,c){var t,s,r,q=b.Q
if(q==null)q=b.Q=new Map()
t=c.as
s=q.get(t)
if(s!=null)return s
r=A.ew(a,b,c.w===9?c.y:[c])
q.set(t,r)
return r},
fn(a,b,c,d){return A.hE(A.hy(a,b,c,d))},
ax(a,b){b.a=A.i4
b.b=A.i5
return b},
bW(a,b,c){var t,s,r=a.eC.get(c)
if(r!=null)return r
t=new A.Z(null,null)
t.w=b
t.as=c
s=A.ax(a,t)
a.eC.set(c,s)
return s},
fl(a,b,c){var t,s=b.as+"?",r=a.eC.get(s)
if(r!=null)return r
t=A.hK(a,b,s,c)
a.eC.set(s,t)
return t},
hK(a,b,c,d){var t,s,r
if(d){t=b.w
s=!0
if(!A.aP(b))if(!(b===u.P||b===u.T))if(t!==6)s=t===7&&A.b7(b.x)
if(s)return b
else if(t===1)return u.P}r=new A.Z(null,null)
r.w=6
r.x=b
r.as=c
return A.ax(a,r)},
fk(a,b,c){var t,s=b.as+"/",r=a.eC.get(s)
if(r!=null)return r
t=A.hI(a,b,s,c)
a.eC.set(s,t)
return t},
hI(a,b,c,d){var t,s
if(d){t=b.w
if(A.aP(b)||b===u.K)return b
else if(t===1)return A.bV(a,"eY",[b])
else if(b===u.P||b===u.T)return u.bc}s=new A.Z(null,null)
s.w=7
s.x=b
s.as=c
return A.ax(a,s)},
hL(a,b){var t,s,r=""+b+"^",q=a.eC.get(r)
if(q!=null)return q
t=new A.Z(null,null)
t.w=13
t.x=b
t.as=r
s=A.ax(a,t)
a.eC.set(r,s)
return s},
bU(a){var t,s,r,q=a.length
for(t="",s="",r=0;r<q;++r,s=",")t+=s+a[r].as
return t},
hH(a){var t,s,r,q,p,o=a.length
for(t="",s="",r=0;r<o;r+=3,s=","){q=a[r]
p=a[r+1]?"!":":"
t+=s+q+p+a[r+2].as}return t},
bV(a,b,c){var t,s,r,q=b
if(c.length>0)q+="<"+A.bU(c)+">"
t=a.eC.get(q)
if(t!=null)return t
s=new A.Z(null,null)
s.w=8
s.x=b
s.y=c
if(c.length>0)s.c=c[0]
s.as=q
r=A.ax(a,s)
a.eC.set(q,r)
return r},
ew(a,b,c){var t,s,r,q,p,o
if(b.w===9){t=b.x
s=b.y.concat(c)}else{s=c
t=b}r=t.as+(";<"+A.bU(s)+">")
q=a.eC.get(r)
if(q!=null)return q
p=new A.Z(null,null)
p.w=9
p.x=t
p.y=s
p.as=r
o=A.ax(a,p)
a.eC.set(r,o)
return o},
fm(a,b,c){var t,s,r="+"+(b+"("+A.bU(c)+")"),q=a.eC.get(r)
if(q!=null)return q
t=new A.Z(null,null)
t.w=10
t.x=b
t.y=c
t.as=r
s=A.ax(a,t)
a.eC.set(r,s)
return s},
fj(a,b,c){var t,s,r,q,p,o=b.as,n=c.a,m=n.length,l=c.b,k=l.length,j=c.c,i=j.length,h="("+A.bU(n)
if(k>0){t=m>0?",":""
h+=t+"["+A.bU(l)+"]"}if(i>0){t=m>0?",":""
h+=t+"{"+A.hH(j)+"}"}s=o+(h+")")
r=a.eC.get(s)
if(r!=null)return r
q=new A.Z(null,null)
q.w=11
q.x=b
q.y=c
q.as=s
p=A.ax(a,q)
a.eC.set(s,p)
return p},
ex(a,b,c,d){var t,s=b.as+("<"+A.bU(c)+">"),r=a.eC.get(s)
if(r!=null)return r
t=A.hJ(a,b,c,s,d)
a.eC.set(s,t)
return t},
hJ(a,b,c,d,e){var t,s,r,q,p,o,n,m
if(e){t=c.length
s=A.dS(t)
for(r=0,q=0;q<t;++q){p=c[q]
if(p.w===1){s[q]=p;++r}}if(r>0){o=A.az(a,b,s,0)
n=A.b5(a,c,s,0)
return A.ex(a,o,n,c!==n)}}m=new A.Z(null,null)
m.w=12
m.x=b
m.y=c
m.as=d
return A.ax(a,m)},
hy(a,b,c,d){return{u:a,e:b,r:c,s:[],p:0,n:d}},
hE(a){var t,s,r,q,p,o,n,m=a.r,l=a.s
for(t=m.length,s=0;s<t;){r=m.charCodeAt(s)
if(r>=48&&r<=57)s=A.hA(s+1,r,m,l)
else if((((r|32)>>>0)-97&65535)<26||r===95||r===36||r===124)s=A.fg(a,s,m,l,!1)
else if(r===46)s=A.fg(a,s,m,l,!0)
else{++s
switch(r){case 44:break
case 58:l.push(!1)
break
case 33:l.push(!0)
break
case 59:l.push(A.aJ(a.u,a.e,l.pop()))
break
case 94:l.push(A.hL(a.u,l.pop()))
break
case 35:l.push(A.bW(a.u,5,"#"))
break
case 64:l.push(A.bW(a.u,2,"@"))
break
case 126:l.push(A.bW(a.u,3,"~"))
break
case 60:l.push(a.p)
a.p=l.length
break
case 62:A.hC(a,l)
break
case 38:A.hB(a,l)
break
case 63:q=a.u
l.push(A.fl(q,A.aJ(q,a.e,l.pop()),a.n))
break
case 47:q=a.u
l.push(A.fk(q,A.aJ(q,a.e,l.pop()),a.n))
break
case 40:l.push(-3)
l.push(a.p)
a.p=l.length
break
case 41:A.hz(a,l)
break
case 91:l.push(a.p)
a.p=l.length
break
case 93:p=l.splice(a.p)
A.fh(a.u,a.e,p)
a.p=l.pop()
l.push(p)
l.push(-1)
break
case 123:l.push(a.p)
a.p=l.length
break
case 125:p=l.splice(a.p)
A.hF(a.u,a.e,p)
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
return A.aJ(a.u,a.e,n)},
hA(a,b,c,d){var t,s,r=b-48
for(t=c.length;a<t;++a){s=c.charCodeAt(a)
if(!(s>=48&&s<=57))break
r=r*10+(s-48)}d.push(r)
return a},
fg(a,b,c,d,e){var t,s,r,q,p,o,n=b+1
for(t=c.length;n<t;++n){s=c.charCodeAt(n)
if(s===46){if(e)break
e=!0}else{if(!((((s|32)>>>0)-97&65535)<26||s===95||s===36||s===124))r=s>=48&&s<=57
else r=!0
if(!r)break}}q=c.substring(b,n)
if(e){t=a.u
p=a.e
if(p.w===9)p=p.x
o=A.hP(t,p.x)[q]
if(o==null)A.a1('No "'+q+'" in "'+A.hu(p)+'"')
d.push(A.bX(t,p,o))}else d.push(q)
return n},
hC(a,b){var t,s=a.u,r=A.ff(a,b),q=b.pop()
if(typeof q=="string")b.push(A.bV(s,q,r))
else{t=A.aJ(s,a.e,q)
switch(t.w){case 11:b.push(A.ex(s,t,r,a.n))
break
default:b.push(A.ew(s,t,r))
break}}},
hz(a,b){var t,s,r,q=a.u,p=b.pop(),o=null,n=null
if(typeof p=="number")switch(p){case-1:o=b.pop()
break
case-2:n=b.pop()
break
default:b.push(p)
break}else b.push(p)
t=A.ff(a,b)
p=b.pop()
switch(p){case-3:p=b.pop()
if(o==null)o=q.sEA
if(n==null)n=q.sEA
s=A.aJ(q,a.e,p)
r=new A.cC()
r.a=t
r.b=o
r.c=n
b.push(A.fj(q,s,r))
return
case-4:b.push(A.fm(q,b.pop(),t))
return
default:throw A.b(A.c3("Unexpected state under `()`: "+A.k(p)))}},
hB(a,b){var t=b.pop()
if(0===t){b.push(A.bW(a.u,1,"0&"))
return}if(1===t){b.push(A.bW(a.u,4,"1&"))
return}throw A.b(A.c3("Unexpected extended operation "+A.k(t)))},
ff(a,b){var t=b.splice(a.p)
A.fh(a.u,a.e,t)
a.p=b.pop()
return t},
aJ(a,b,c){if(typeof c=="string")return A.bV(a,c,a.sEA)
else if(typeof c=="number"){b.toString
return A.hD(a,b,c)}else return c},
fh(a,b,c){var t,s=c.length
for(t=0;t<s;++t)c[t]=A.aJ(a,b,c[t])},
hF(a,b,c){var t,s=c.length
for(t=2;t<s;t+=3)c[t]=A.aJ(a,b,c[t])},
hD(a,b,c){var t,s,r=b.w
if(r===9){if(c===0)return b.x
t=b.y
s=t.length
if(c<=s)return t[c-1]
c-=s
b=b.x
r=b.w}else if(c===0)return b
if(r!==8)throw A.b(A.c3("Indexed base must be an interface type"))
t=b.y
if(c<=t.length)return t[c-1]
throw A.b(A.c3("Bad index "+c+" for "+b.i(0)))},
fJ(a,b,c){var t,s=b.d
if(s==null)s=b.d=new Map()
t=s.get(c)
if(t==null){t=A.z(a,b,null,c,null)
s.set(c,t)}return t},
z(a,b,c,d,e){var t,s,r,q,p,o,n,m,l,k,j
if(b===d)return!0
if(A.aP(d))return!0
t=b.w
if(t===4)return!0
if(A.aP(b))return!1
if(b.w===1)return!0
s=t===13
if(s)if(A.z(a,c[b.x],c,d,e))return!0
r=d.w
q=u.P
if(b===q||b===u.T){if(r===7)return A.z(a,b,c,d.x,e)
return d===q||d===u.T||r===6}if(d===u.K){if(t===7)return A.z(a,b.x,c,d,e)
return t!==6}if(t===7){if(!A.z(a,b.x,c,d,e))return!1
return A.z(a,A.et(a,b),c,d,e)}if(t===6)return A.z(a,q,c,d,e)&&A.z(a,b.x,c,d,e)
if(r===7){if(A.z(a,b,c,d.x,e))return!0
return A.z(a,b,c,A.et(a,d),e)}if(r===6)return A.z(a,b,c,q,e)||A.z(a,b,c,d.x,e)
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
if(!A.z(a,k,c,j,e)||!A.z(a,j,e,k,c))return!1}return A.fA(a,b.x,c,d.x,e)}if(r===11){if(b===u.L)return!0
if(q)return!1
return A.fA(a,b,c,d,e)}if(t===8){if(r!==8)return!1
return A.i9(a,b,c,d,e)}if(p&&r===10)return A.ie(a,b,c,d,e)
return!1},
fA(a2,a3,a4,a5,a6){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1
if(!A.z(a2,a3.x,a4,a5.x,a6))return!1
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
if(!A.z(a2,q[i],a6,h,a4))return!1}for(i=0;i<n;++i){h=m[i]
if(!A.z(a2,q[p+i],a6,h,a4))return!1}for(i=0;i<j;++i){h=m[n+i]
if(!A.z(a2,l[i],a6,h,a4))return!1}g=t.c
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
if(!A.z(a2,f[b+2],a6,h,a4))return!1
break}}while(c<e){if(g[c+1])return!1
c+=3}return!0},
i9(a,b,c,d,e){var t,s,r,q,p,o=b.x,n=d.x
while(o!==n){t=a.tR[o]
if(t==null)return!1
if(typeof t=="string"){o=t
continue}s=t[n]
if(s==null)return!1
r=s.length
q=r>0?new Array(r):v.typeUniverse.sEA
for(p=0;p<r;++p)q[p]=A.bX(a,b,s[p])
return A.fq(a,q,null,c,d.y,e)}return A.fq(a,b.y,null,c,d.y,e)},
fq(a,b,c,d,e,f){var t,s=b.length
for(t=0;t<s;++t)if(!A.z(a,b[t],d,e[t],f))return!1
return!0},
ie(a,b,c,d,e){var t,s=b.y,r=d.y,q=s.length
if(q!==r.length)return!1
if(b.x!==d.x)return!1
for(t=0;t<q;++t)if(!A.z(a,s[t],c,r[t],e))return!1
return!0},
b7(a){var t=a.w,s=!0
if(!(a===u.P||a===u.T))if(!A.aP(a))if(t!==6)s=t===7&&A.b7(a.x)
return s},
aP(a){var t=a.w
return t===2||t===3||t===4||t===5||a===u.X},
fp(a,b){var t,s,r=Object.keys(b),q=r.length
for(t=0;t<q;++t){s=r[t]
a[s]=b[s]}},
dS(a){return a>0?new Array(a):v.typeUniverse.sEA},
Z:function Z(a,b){var _=this
_.a=a
_.b=b
_.r=_.f=_.d=_.c=null
_.w=0
_.as=_.Q=_.z=_.y=_.x=null},
cC:function cC(){this.c=this.b=this.a=null},
dQ:function dQ(a){this.a=a},
cB:function cB(){},
b3:function b3(a){this.a=a},
fi(a,b,c){return 0},
aN:function aN(a,b){var _=this
_.a=a
_.e=_.d=_.c=_.b=null
_.$ti=b},
aw:function aw(a,b){this.a=a
this.$ti=b},
hn(a,b){return new A.a8(a.h("@<0>").C(b).h("a8<1,2>"))},
bu(a,b,c){return b.h("@<0>").C(c).h("f3<1,2>").a(A.iE(a,new A.a8(b.h("@<0>").C(c).h("a8<1,2>"))))},
F(a,b){return new A.a8(a.h("@<0>").C(b).h("a8<1,2>"))},
f4(a){return new A.aH(a.h("aH<0>"))},
dk(a){return new A.aH(a.h("aH<0>"))},
ev(){var t=Object.create(null)
t["<non-identifier-key>"]=t
delete t["<non-identifier-key>"]
return t},
fe(a,b,c){var t=new A.aI(a,b,c.h("aI<0>"))
t.c=a.e
return t},
ho(a,b,c){var t=A.hn(b,c)
a.K(0,new A.dj(t,b,c))
return t},
aY(a,b){var t,s=A.f4(b)
for(t=J.b9(a);t.p();)s.k(0,b.a(t.gt()))
return s},
dl(a){var t,s
if(A.eH(a))return"{...}"
t=new A.b0("")
try{s={}
B.a.k($.T,a)
t.a+="{"
s.a=!0
a.K(0,new A.dm(s,t))
t.a+="}"}finally{if(0>=$.T.length)return A.a($.T,-1)
$.T.pop()}s=t.a
return s.charCodeAt(0)==0?s:s},
aH:function aH(a){var _=this
_.a=0
_.f=_.e=_.d=_.c=_.b=null
_.r=0
_.$ti=a},
cF:function cF(a){this.a=a
this.c=this.b=null},
aI:function aI(a,b,c){var _=this
_.a=a
_.b=b
_.d=_.c=null
_.$ti=c},
dj:function dj(a,b,c){this.a=a
this.b=b
this.c=c},
w:function w(){},
S:function S(){},
dm:function dm(a,b){this.a=a
this.b=b},
bY:function bY(){},
aZ:function aZ(){},
bK:function bK(){},
as:function as(){},
bT:function bT(){},
b4:function b4(){},
im(a,b){var t,s,r,q=null
try{q=JSON.parse(a)}catch(s){t=A.eK(s)
r=String(t)
throw A.b(new A.cd(r))}r=A.dU(q)
return r},
dU(a){var t
if(a==null)return null
if(typeof a!="object")return a
if(!Array.isArray(a))return new A.cD(a,Object.create(null))
for(t=0;t<a.length;++t)a[t]=A.dU(a[t])
return a},
f1(a,b,c){return new A.br(a,b)},
hY(a){return a.cm()},
hw(a,b){return new A.dD(a,[],A.iA())},
hx(a,b,c){var t,s=new A.b0(""),r=A.hw(s,b)
r.a7(a)
t=s.a
return t.charCodeAt(0)==0?t:t},
cD:function cD(a,b){this.a=a
this.b=b
this.c=null},
cE:function cE(a){this.a=a},
c6:function c6(){},
c8:function c8(){},
br:function br(a,b){this.a=a
this.b=b},
co:function co(a,b){this.a=a
this.b=b},
df:function df(){},
dh:function dh(a){this.b=a},
dg:function dg(a){this.a=a},
dE:function dE(){},
dF:function dF(a,b){this.a=a
this.b=b},
dD:function dD(a,b,c){this.c=a
this.a=b
this.b=c},
aa(a,b,c,d){var t,s=c?J.f0(a,d):J.f_(a,d)
if(a!==0&&b!=null)for(t=0;t<s.length;++t)s[t]=b
return s},
bw(a,b,c){var t,s=A.d([],c.h("l<0>"))
for(t=J.b9(a);t.p();)B.a.k(s,c.a(t.gt()))
if(b)return s
s.$flags=1
return s},
bv(a,b){var t,s=A.d([],b.h("l<0>"))
for(t=a.gv(a);t.p();)B.a.k(s,t.gt())
return s},
B(a,b){var t=A.bw(a,!1,b)
t.$flags=3
return t},
fa(a,b,c){var t=J.b9(b)
if(!t.p())return a
if(c.length===0){do a+=A.k(t.gt())
while(t.p())}else{a+=A.k(t.gt())
while(t.p())a=a+c+A.k(t.gt())}return a},
hh(a){return new A.ca(a)},
cb(a){if(typeof a=="number"||A.eB(a)||a==null)return J.c0(a)
if(typeof a=="string")return JSON.stringify(a)
return A.f8(a)},
c3(a){return new A.c2(a)},
p(a){return new A.a5(!1,null,null,a)},
ht(a,b){return new A.bE(null,null,!0,a,b,"Value not in range")},
ad(a,b,c,d,e){return new A.bE(b,c,!0,a,d,"Invalid value")},
es(a,b,c){if(0>a||a>c)throw A.b(A.ad(a,0,c,"start",null))
if(b!=null){if(a>b||b>c)throw A.b(A.ad(b,a,c,"end",null))
return b}return c},
ds(a,b){if(a<0)throw A.b(A.ad(a,0,null,b,null))
return a},
en(a,b,c,d){return new A.bm(b,!0,a,d,"Index out of range")},
cA(a){return new A.bL(a)},
fc(a){return new A.cy(a)},
ae(a){return new A.bH(a)},
N(a){return new A.c7(a)},
hj(a,b,c){var t,s
if(A.eH(a)){if(b==="("&&c===")")return"(...)"
return b+"..."+c}t=A.d([],u.s)
B.a.k($.T,a)
try{A.ij(a,t)}finally{if(0>=$.T.length)return A.a($.T,-1)
$.T.pop()}s=A.fa(b,u.U.a(t),", ")+c
return s.charCodeAt(0)==0?s:s},
ep(a,b,c){var t,s
if(A.eH(a))return b+"..."+c
t=new A.b0(b)
B.a.k($.T,a)
try{s=t
s.a=A.fa(s.a,a,", ")}finally{if(0>=$.T.length)return A.a($.T,-1)
$.T.pop()}t.a+=c
s=t.a
return s.charCodeAt(0)==0?s:s},
ij(a,b){var t,s,r,q,p,o,n,m=a.gv(a),l=0,k=0
for(;;){if(!(l<80||k<3))break
if(!m.p())return
t=A.k(m.gt())
B.a.k(b,t)
l+=t.length+2;++k}if(!m.p()){if(k<=5)return
if(0>=b.length)return A.a(b,-1)
s=b.pop()
if(0>=b.length)return A.a(b,-1)
r=b.pop()}else{q=m.gt();++k
if(!m.p()){if(k<=4){B.a.k(b,A.k(q))
return}s=A.k(q)
if(0>=b.length)return A.a(b,-1)
r=b.pop()
l+=s.length+2}else{p=m.gt();++k
for(;m.p();q=p,p=o){o=m.gt();++k
if(k>100){for(;;){if(!(l>75&&k>3))break
if(0>=b.length)return A.a(b,-1)
l-=b.pop().length+2;--k}B.a.k(b,"...")
return}}r=A.k(q)
s=A.k(p)
l+=s.length+r.length+4}}if(k>b.length+2){l+=5
n="..."}else n=null
for(;;){if(!(l>80&&b.length>3))break
if(0>=b.length)return A.a(b,-1)
l-=b.pop().length+2
if(n==null){l+=5
n="..."}}if(n!=null)B.a.k(b,n)
B.a.k(b,r)
B.a.k(b,s)},
f5(a,b,c,d){var t
if(B.o===c){t=J.U(a)
b=J.U(b)
return A.eu(A.at(A.at($.ej(),t),b))}if(B.o===d){t=J.U(a)
b=J.U(b)
c=J.U(c)
return A.eu(A.at(A.at(A.at($.ej(),t),b),c))}t=J.U(a)
b=J.U(b)
c=J.U(c)
d=J.U(d)
d=A.eu(A.at(A.at(A.at(A.at($.ej(),t),b),c),d))
return d},
ca:function ca(a){this.a=a},
dA:function dA(){},
u:function u(){},
c2:function c2(a){this.a=a},
bJ:function bJ(){},
a5:function a5(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
bE:function bE(a,b,c,d,e,f){var _=this
_.e=a
_.f=b
_.a=c
_.b=d
_.c=e
_.d=f},
bm:function bm(a,b,c,d,e){var _=this
_.f=a
_.a=b
_.b=c
_.c=d
_.d=e},
bL:function bL(a){this.a=a},
cy:function cy(a){this.a=a},
bH:function bH(a){this.a=a},
c7:function c7(a){this.a=a},
cp:function cp(){},
bG:function bG(){},
dB:function dB(a){this.a=a},
cd:function cd(a){this.a=a},
f:function f(){},
ab:function ab(a,b,c){this.a=a
this.b=b
this.$ti=c},
bC:function bC(){},
q:function q(){},
dv:function dv(){this.b=this.a=0},
b0:function b0(a){this.a=a},
cT(a){var t,s,r,q,p,o,n,m,l,k,j,i,h=A.eX(a),g=h.a,f=h.b,e=h.c
if(g===0){if(e===0)t=$.W()
else t=new Float64Array(e)
return new A.v(0,t)}if(e===0)s=$.W()
else s=new Float64Array(e)
for(t=a.length,r=s.length,q=s.$flags|0,p=0;p<t;++p){o=a[p]
n=o.a/g/f
for(m=o.b,l=m.length,k=0;k<e;++k){if(!(k<r))return A.a(s,k)
j=s[k]
if(!(k<l))return A.a(m,k)
i=m[k]
q&2&&A.n(s)
s[k]=j+n*i}}return new A.v(g*f,s)},
bf(a){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f=A.eX(a),e=f.a,d=f.b,c=f.c
if(e===0)throw A.b(A.ae("A zero vector has no direction."))
t=u.n
s=A.d([],t)
for(r=a.length,q=0;p=a.length,q<p;a.length===r||(0,A.j)(a),++q)s.push(a[q].a/e/d)
r=c===0
if(r)o=$.W()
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
if(r)l=$.W()
else{l=A.d([],t)
for(j=0;j<c;++j){if(!(k<a.length))return A.a(a,k)
i=a[k].b
if(!(j<i.length))return A.a(i,j)
i=i[j]
if(!(k<s.length))return A.a(s,k)
h=s[k]
if(!(j<n))return A.a(o,j)
l.push((i-h*o[j])/d/e)}l=new Float64Array(A.G(l))}p.push(new A.v(m,l))}return p},
eX(a){var t,s,r,q,p,o,n,m
if(a.length===0)return B.a1
t=B.a.gaX(a).b.length
for(s=a.length,r=0,q=0;q<s;++q){p=a[q]
if(p.b.length!==t)throw A.b(A.p("Dual components need one local dimension."))
o=p.a
if(!isFinite(o))throw A.b(A.ae("A geometric vector must have finite coordinates."))
r=Math.max(r,Math.abs(o))}if(r===0)return new A.aL(0,0,t)
for(n=0,q=0;q<s;++q){m=a[q].a/r
n+=m*m}return new A.aL(r,Math.sqrt(n),t)},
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
a4(a,b){var t,s,r,q,p
for(t=a.length,s=b.length,r=0,q=0;q<t;++q){p=a[q]
if(!(q<s))return A.a(b,q)
r+=p*b[q]}return r},
eC(a,b,c,d,e){var t,s,r,q,p,o,n,m=a.a,l=new Float64Array(m),k=a.b,j=new Float64Array(k),i=new Float64Array(k)
a.V(e,l)
for(t=b.length,s=0;s<m;++s){r=l[s]
if(!(s<t))return A.a(b,s)
q=b[s]
if(!(s<m))return A.a(l,s)
l[s]=r+q}a.R(l,j)
a.R(b,i)
for(m=c.length,t=e.length,p=0;p<k;++p){r=j[p]
if(!(p<m))return A.a(c,p)
q=c[p]
if(!(p<t))return A.a(e,p)
o=e[p]
if(!(p<k))return A.a(j,p)
j[p]=r+d*q*o}n=A.M(i)
return n===0?A.M(j):A.M(j)/n},
iV(b9,c0,c1,c2,c3,c4,c5){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6=b9.a,b7=b9.b,b8=c0.length
if(b8!==b7||c4<=0||!isFinite(c4))throw A.b(A.p("Invalid nullspace projection arguments."))
if(b6===0||b7===0)return new A.aC(B.d,new Float64Array(A.G(c0)))
t=b9.e
s=A.M(t)*A.M(c0)
if(!isFinite(s))return new A.aC(B.e,new Float64Array(b7))
r=new A.e9(b6,b9,s,c4)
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
p[h]=g+f}}e=A.ez(p,b7,b6,null,c4,c5,c3)
b8=e.c
if(b8||e.e||!e.d){t=new Float64Array(A.G(c0))
if(b8)b8=B.k
else b8=e.e?B.j:B.e
return r.$3(t,e.a,b8)}d=new Float64Array(A.G(c0))
c=new A.ea(d,b7,p,b6)
for(b8=e.a,j=0;j<b8;++j)c.$1(j)
B.b.U(d,0,b8,0)
for(j=b8-1;j>=0;--j)c.$1(j)
return r.$4(d,b8,B.d,b8)}b=new Float64Array(b6)
b9.V(c0,b)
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
a3[k]=h}a8=A.a4(a1,a2)
t=c4*a
b0=0
for(;;){if(!(b0<c3)){a9=B.j
break}o=c5.$0()
if(o==null?!1:o){a9=B.k
break}b9.R(a3,a5)
b9.V(a5,a4)
b1=A.a4(a3,a4)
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
a2[k]=o/n}b3=A.a4(a1,a2)
b4=b3/a8
for(k=0;k<b6;++k){o=a2[k]
n=a3[k]
if(!(k<b6))return A.a(a3,k)
a3[k]=o+b4*n}++b0
a8=b3}b9.R(a0,a5)
d=new Float64Array(b7)
for(b5=0;b5<b7;++b5){if(!(b5<b8))return A.a(c0,b5)
t=c0[b5]
q=a5[b5]
if(!(b5<b7))return A.a(d,b5)
d[b5]=t-q}return r.$3(d,b0,a9)},
fH(a,b,c,d,e){var t,s,r,q,p,o=null,n=A.ez(new Float64Array(A.G(a)),b,c,o,d,e,o)
if(n.c||!n.d)return o
t=n.a
s=n.b
r=u.S
q=A.E(s).h("w.E")
p=A.B(A.cw(s,0,A.dZ(t,"count",r),q),r)
A.B(A.cw(s,t,o,q),r)
return new A.d7(t,p)},
ez(c0,c1,c2,c3,c4,c5,c6){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6,b7,b8={},b9=J.cm(c2,u.S)
for(t=0;t<c2;++t)b9[t]=t
s=new Int32Array(A.G(b9))
r=new Float64Array(c2)
q=new Float64Array(c2)
b8.a=b8.b=b8.c=b8.d=0
p=new A.dY(b8,s)
o=new A.dX(b8,c1,c0,c2)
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
du:function du(a,b,c,d,e){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e},
ao:function ao(a,b){this.a=a
this.b=b},
K:function K(a,b,c){this.a=a
this.b=b
this.c=c},
c9:function c9(){},
cu:function cu(){},
c1:function c1(){},
d7:function d7(a,b){this.a=a
this.b=b},
aC:function aC(a,b){this.a=a
this.b=b},
e9:function e9(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
ea:function ea(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
bS:function bS(a,b,c,d,e,f,g,h){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h},
dY:function dY(a,b){this.a=a
this.b=b},
dX:function dX(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
ai(a,b){var t,s,r=A.d([],u.W)
for(t=0;t<3;++t){if(!(t<a.length))return A.a(a,t)
s=a[t]
if(!(t<b.length))return A.a(b,t)
r.push(s.u(0,b[t]))}return r},
fw(a,b){var t,s
if(0>=a.length)return A.a(a,0)
t=a[0]
if(0>=b.length)return A.a(b,0)
t=t.l(0,b[0])
if(1>=a.length)return A.a(a,1)
s=a[1]
if(1>=b.length)return A.a(b,1)
s=t.q(0,s.l(0,b[1]))
if(2>=a.length)return A.a(a,2)
t=a[2]
if(2>=b.length)return A.a(b,2)
return s.q(0,t.l(0,b[2]))},
i_(a,b){var t
if(0>=a.length)return A.a(a,0)
t=a[0].l(0,b.a)
if(1>=a.length)return A.a(a,1)
t=t.q(0,a[1].l(0,b.b))
if(2>=a.length)return A.a(a,2)
return t.q(0,a[2].l(0,b.c))},
fv(a,b){var t,s,r,q
if(1>=a.length)return A.a(a,1)
t=a[1]
if(2>=b.length)return A.a(b,2)
t=t.l(0,b[2])
if(2>=a.length)return A.a(a,2)
s=a[2]
if(1>=b.length)return A.a(b,1)
s=t.u(0,s.l(0,b[1]))
if(2>=a.length)return A.a(a,2)
t=a[2]
if(0>=b.length)return A.a(b,0)
t=t.l(0,b[0])
if(0>=a.length)return A.a(a,0)
r=a[0]
if(2>=b.length)return A.a(b,2)
r=t.u(0,r.l(0,b[2]))
if(0>=a.length)return A.a(a,0)
t=a[0]
if(1>=b.length)return A.a(b,1)
t=t.l(0,b[1])
if(1>=a.length)return A.a(a,1)
q=a[1]
if(0>=b.length)return A.a(b,0)
return A.d([s,r,t.u(0,q.l(0,b[0]))],u.W)},
aF:function aF(a,b,c){this.a=a
this.b=b
this.c=c},
bk:function bk(a){this.a=a},
da:function da(a){this.a=a},
bh:function bh(a,b){this.a=a
this.b=b},
bj:function bj(a,b){this.a=a
this.b=b},
cU:function cU(a,b){this.c=a
this.d=b},
cX:function cX(){},
cY:function cY(){},
d0:function d0(a){this.a=a},
cZ:function cZ(){},
d_:function d_(){},
cW:function cW(a){this.a=a},
cV:function cV(a,b){this.a=a
this.b=b},
em(a,b,c,d,e){var t=u.i,s=A.B(e,t),r=e.length,q=A.B(c==null?A.aa(r,-1/0,!1,t):c,t),p=A.B(d==null?A.aa(e.length,1/0,!1,t):d,t),o=e.length
o=A.aa(o,1,!1,t)
r=new A.cg(b,s,a,q,p,A.B(o,t),new A.cc(r))
r.bh(a,b,c,null,null,d,e)
return r},
hi(a,b,c,d,e){return A.dy(a,b,c,d,1,null,e,null)},
dy(a,b,c,d,e,f,g,h){var t,s=new A.dz(b,d,a),r=A.B(c,u.N),q=u.i,p=A.aa(d,g,!1,q)
p=A.B(p,q)
t=A.aa(d,e,!1,q)
r=new A.b1(a,b,r,d,s,p,A.B(t,q))
r.bj(s,b,c,d,e,f,g,h)
return r},
fy(a,a0,a1,a2,a3,a4,a5,a6){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b=a4==null
if(b)t=0
else t=a5==null?B.a.a4(a2,0,new A.dW(),u.S):a5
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
if(q)g=$.W()
else g=new Float64Array(t)
k.push(new A.v(h,g))}else{h=h[i]
g=l+i
if(g<0||g>=t){A.aa(t,0,!1,r)
A.a1(new A.bm(t,!0,g,null,"Index out of range"))}f=new Float64Array(t)
if(!(g>=0&&g<t))return A.a(f,g)
f[g]=1
k.push(new A.v(h,f))}++i}B.a.k(s,k)
if(!(m<a2.length))return A.a(a2,m)
n+=a2[m].length}e=a1.$1(s)
b=e.length
if(b!==a0)throw A.b(A.ae("Residual "+a+" returned "+b+" components; expected "+a0+"."))
for(r=a2.length,q=a3.$flags|0,d=0;d<a0;++d){if(!(d<b))return A.a(e,d)
p=e[d]
q&2&&A.n(a3)
if(!(d<a3.length))return A.a(a3,d)
a3[d]=p.a
if(a4==null)continue
if(e[d].b.length!==t)throw A.b(A.ae("Residual "+a+" returned a mismatched Dual dimension."))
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
hg(a){var t=u.N,s=u.S
s=new A.cK(a.a,a.b,A.F(t,s),A.F(t,s),A.F(s,u.bz),A.F(s,s),A.d([],u.e))
s.bg(a)
return s},
eZ(a,b,c,d){var t=u.i,s=A.B(c,t)
t=new A.bi(b,s,d,A.B(a==null?A.aa(c.length,1,!1,t):a,t))
t.bi(a,b,c,d)
return t},
ir(a,b){var t,s,r,q,p,o,n=u.z
n=A.F(n,n)
for(t=a.a,s=t.length,r=u.i,q=0;q<s;++q){p=t[q]
if(!(q<b.length))return A.a(b,q)
o=A.bw(b[q],!1,r)
o.$flags=3
n.n(0,p.a,o)}return A.eV(n,u.N,u.o)},
dV(a){var t,s,r=A.d([],u.w)
for(t=a.length,s=0;s<a.length;a.length===t||(0,A.j)(a),++s)r.push(new Float64Array(A.G(a[s])))
return r},
ip(a,b){var t,s,r=a.length,q=b.length
if(r!==q)return!1
for(t=0;t<r;++t){s=a[t]
if(!(t<q))return A.a(b,t)
if(s!==b[t])return!1}return!0},
il(a,b,c){},
cf:function cf(){},
d1:function d1(){},
cc:function cc(a){this.a=a},
cg:function cg(a,b,c,d,e,f,g){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g},
d3:function d3(){},
bl:function bl(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
d8:function d8(){},
d9:function d9(){},
b1:function b1(a,b,c,d,e,f,g){var _=this
_.r=a
_.a=b
_.b=c
_.c=d
_.d=e
_.e=f
_.f=g},
dz:function dz(a,b,c){this.a=a
this.b=b
this.c=c},
dW:function dW(){},
d2:function d2(a,b){this.a=a
this.b=b},
cK:function cK(a,b,c,d,e,f,g){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g},
cR:function cR(a){this.a=a},
cL:function cL(a){this.a=a},
cM:function cM(){},
cN:function cN(a){this.a=a},
cO:function cO(){},
cP:function cP(){},
cQ:function cQ(){},
cS:function cS(){},
ap:function ap(a,b){this.a=a
this.b=b},
ci:function ci(a,b,c,d,e,f,g,h,i){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h
_.x=i},
bi:function bi(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
d4:function d4(){},
d5:function d5(){},
ch:function ch(a,b,c,d,e,f,g,h){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f
_.r=g
_.w=h},
a2:function a2(a,b){this.a=a
this.b=b},
d6:function d6(){},
aB:function aB(a,b,c){this.a=a
this.d=b
this.f=c},
db:function db(a,b,c,d){var _=this
_.a=a
_.c=b
_.d=c
_.e=d},
dc:function dc(a,b,c){var _=this
_.a=a
_.b=$
_.c=null
_.d=$
_.e=b
_.f=c
_.r=null
_.w=0
_.x=!1},
aM:function aM(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
aG:function aG(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.f=_.e=0
_.w=_.r=$},
bZ:function bZ(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=$
_.f=null
_.r=!1},
dT:function dT(a,b,c,d,e,f,g,h,i,j,k,l,m){var _=this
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
dH:function dH(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
av:function av(a,b,c){this.a=a
this.b=b
this.c=c},
dG:function dG(a,b,c,d){var _=this
_.a=a
_.b=b
_.c=c
_.d=d},
cG:function cG(a,b,c,d,e,f,g,h,i,j,k,l,m){var _=this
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
dL:function dL(a){this.a=a},
dM:function dM(){},
dO:function dO(a,b,c,d,e,f){var _=this
_.a=a
_.b=b
_.c=c
_.d=d
_.e=e
_.f=f},
dN:function dN(a){this.a=a},
dP:function dP(){},
dJ:function dJ(a){this.a=a},
dK:function dK(a){this.a=a},
iX(g0){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6,b7,b8,b9,c0,c1,c2,c3,c4,c5,c6,c7,c8,c9,d0,d1,d2,d3,d4,d5,d6,d7,d8,d9,e0,e1,e2,e3,e4,e5,e6,e7,e8,e9,f0,f1,f2,f3=null,f4="kind",f5="length",f6="angle",f7="edge",f8="other",f9="point"
try{t=u.cg.a(B.h.bQ(g0,f3))
e0=u.j
s=e0.a(J.c(t,"points"))
r=e0.a(J.c(t,"constraints"))
q=u.cO.a(J.c(t,"target"))
if(J.A(s)<3||J.h3(r))throw A.b(B.p)
if(J.A(s)>32||J.A(r)>48){j=B.h.X(A.bu(["status","too-large","points",J.A(s),"constraints",J.A(r)],u.N,u.K),f3)
return j}p=0
for(;;){e1=p
e2=J.A(r)
if(typeof e1!=="number")return e1.E()
if(!(e1<e2))break
o=J.c(r,p)
if(J.am(J.c(o,f4),f5)&&A.a_(J.c(o,f5))<0.01){j=B.h.X(A.bu(["status","below-minimum","relation",p],u.N,u.K),f3)
return j}if(J.am(J.c(o,f4),f6)){n=A.a_(J.c(o,f6))
e1=n
if(typeof e1!=="number")return e1.E()
if(!(e1<0.01)){e1=n
if(typeof e1!=="number")return e1.aB()
e1=e1>179.99}else e1=!0
if(e1){j=B.h.X(A.bu(["status","below-minimum","relation",p],u.N,u.K),f3)
return j}}e1=p
if(typeof e1!=="number")return e1.q()
p=e1+1}e1=u.N
e2=u._
e3=u.A
e4=!0
if(isFinite(1e-7))e4=!isFinite(1e-9)
if(e4)A.a1(A.p("Geometry tolerances must be finite and positive."))
m=new A.cU(A.F(e1,e2),A.F(e1,e3))
l=m.ca("origin",B.a7,!0)
k=new A.bj(l,B.a8.aw())
j=A.d([],u.k)
i=0
e4=u.n
e5=isFinite(0)
for(;;){e6=i
e7=J.A(s)
if(typeof e6!=="number")return e6.E()
if(!(e6<e7))break
e6="p"+A.k(i)
e7=A.a_(J.c(J.c(s,i),0))
e8=A.a_(J.c(J.c(s,i),1))
e9=J.am(i,0)
if(!(isFinite(e7)&&isFinite(e8)&&e5))A.a1(A.p("A point must be finite."))
e7=A.em(e9,e6,f3,f3,A.d([e7,e8,0],e4))
e8=m.c
e9=e7.a
if(e8.G(e9))A.a1(A.p("Duplicate geometric parameter "+e9+"."))
e8.n(0,e9,e7)
J.an(j,new A.bk(e6))
e6=i
if(typeof e6!=="number")return e6.q()
i=e6+1}h=j
g=1
for(;;){j=g
e5=J.A(h)
if(typeof j!=="number")return j.E()
if(!(j<e5))break
m.az("xy"+A.k(g),J.c(h,g),k)
j=g
if(typeof j!=="number")return j.q()
g=j+1}f=new A.eh(h)
e=0
j=u.t
e5=u.s
for(;;){e6=e
e7=J.A(r)
if(typeof e6!=="number")return e6.E()
if(!(e6<e7))break
d=J.c(r,e)
c="constraint"+A.k(e)
b=A.ah(J.c(d,f4))
switch(b){case"horizontal":a=f.$1(A.m(J.c(d,f7)))
m.az(c,a.b,new A.bj(a.a,B.a9.aw()))
break
case"vertical":a0=f.$1(A.m(J.c(d,f7)))
m.az(c,a0.b,new A.bj(a0.a,B.aa.aw()))
break
case"length":a1=f.$1(A.m(J.c(d,f7)))
a2=A.a_(J.c(d,f5))
m.bT(c,a1.a,a1.b,m.bS("length"+A.k(e),a2,0.01))
break
case"parallel":m.c7(c,f.$1(A.m(J.c(d,f7))),f.$1(A.m(J.c(d,f8))))
break
case"perpendicular":m.c8(c,f.$1(A.m(J.c(d,f7))),f.$1(A.m(J.c(d,f8))))
break
case"equal":m.bW(c,f.$1(A.m(J.c(d,f7))),f.$1(A.m(J.c(d,f8))))
break
case"angle":a3=A.a_(J.c(d,f6))
e6=a3
if(typeof e6!=="number")return e6.l()
a4=e6*3.141592653589793/180
m.bO(c,f.$1(A.m(J.c(d,f7))),f.$1(A.m(J.c(d,f8))),m.aW("angle"+A.k(e),a4,0.000001,3.141591653589793))
break
case"midpoint":a5=J.c(h,A.m(J.c(d,f9)))
a6=f.$1(A.m(J.c(d,f7)))
a7=A.d([a5.a,a6.a.a,a6.b.a],e5)
e6=a7
e6=A.aY(e6,A.x(e6).c)
f0=A.bv(e6,A.r(e6).c)
a8=f0
a9=A.d([],j)
for(e6=a7,e7=e6.length,f1=0;f1<e6.length;e6.length===e7||(0,A.j)(e6),++f1){b0=e6[f1]
J.an(a9,J.el(a8,b0))}b1=a9
m.a2(A.dy(new A.ec(b1),c,a8,2,1,f3,1e-7,f3))
break
case"symmetric":b2=J.c(h,A.m(J.c(d,f9)))
b3=J.c(h,A.m(J.c(d,"otherPoint")))
b4=f.$1(A.m(J.c(d,"axis")))
b5=A.d([b2.a,b3.a,b4.a.a,b4.b.a],e5)
e6=b5
e6=A.aY(e6,A.x(e6).c)
f0=A.bv(e6,A.r(e6).c)
b6=f0
b7=A.d([],j)
for(e6=b5,e7=e6.length,f1=0;f1<e6.length;e6.length===e7||(0,A.j)(e6),++f1){b8=e6[f1]
J.an(b7,J.el(b6,b8))}b9=b7
m.a2(A.dy(new A.ed(b9),c,b6,2,1,f3,1e-7,f3))
break
case"concentric":c0=f.$1(A.m(J.c(d,f7)))
c1=f.$1(A.m(J.c(d,f8)))
c2=A.a_(J.c(d,"bulge"))
c3=A.a_(J.c(d,"otherBulge"))
if(J.eO(c2)<1e-10||J.eO(c3)<1e-10)throw A.b(B.p)
e6=c2
if(typeof e6!=="number")return A.a0(e6)
e7=c2
if(typeof e7!=="number")return A.a0(e7)
c4=(1/e6-e7)*0.25
e7=c3
if(typeof e7!=="number")return A.a0(e7)
e6=c3
if(typeof e6!=="number")return A.a0(e6)
c5=(1/e7-e6)*0.25
c6=A.d([c0.a.a,c0.b.a,c1.a.a,c1.b.a],e5)
e6=c6
e6=A.aY(e6,A.x(e6).c)
f0=A.bv(e6,A.r(e6).c)
c7=f0
c8=A.d([],j)
for(e6=c6,e7=e6.length,f1=0;f1<e6.length;e6.length===e7||(0,A.j)(e6),++f1){c9=e6[f1]
J.an(c8,J.el(c7,c9))}d0=c8
m.a2(A.dy(new A.ee(d0,c4,c5),c,c7,2,1,f3,1e-7,f3))
break
default:throw A.b(B.p)}e6=e
if(typeof e6!=="number")return e6.q()
e=e6+1}d1=A.d([],u.u)
if(q!=null){d2=A.m(q.j(0,"index"))
d3=e0.a(q.j(0,f9))
a9=d2
if(typeof a9!=="number")return a9.E()
if(!(a9<1)){a9=d2
b7=J.A(h)
if(typeof a9!=="number")return a9.cl()
a9=a9>=b7||J.A(d3)!==2}else a9=!0
if(a9)throw A.b(B.p)
J.an(d1,A.eZ(f3,J.c(h,d2).a,A.d([A.a_(J.c(d3,0)),A.a_(J.c(d3,1)),0],e4),1))}a9=m
b7=a9.c
a9=a9.d
e3=A.hg(new A.d2(A.B(new A.Y(b7,A.r(b7).h("Y<2>")),e2),A.B(new A.Y(a9,A.r(a9).h("Y<2>")),e3)))
a9=u.S
e2=new A.dc(e3,A.dk(a9),A.F(a9,u.M))
e2.bk(e3,f3)
d4=e2.b9(d1)
if(d4.a!==B.n){d5=A.d([],u.O)
d4.d.K(0,new A.ef(d5))
J.h7(d5,new A.eg())
b7=d4.a
d6=A.d([],j)
for(j=d5,j=A.cw(j,0,A.dZ(4,"count",a9),A.x(j).c),a9=j.$ti,j=new A.a9(j,j.gm(0),a9.h("a9<Q.E>")),a9=a9.h("Q.E");j.p();){c8=j.d
d7=c8==null?a9.a(c8):c8
J.an(d6,d7.a)}j=B.h.X(A.bu(["status","unsolved","cause",b7.b,"relations",d6],e1,u.K),f3)
return j}j=d4.gc5()
d8=A.d([],u.D)
for(a9=h,b7=a9.length,f1=0;f1<a9.length;a9.length===b7||(0,A.j)(a9),++f1){d9=a9[f1]
c8=d4.c.j(0,d9.a)
c8.toString
J.an(d8,J.h8(c8,2).ce(0))}j=B.h.X(A.bu(["status","solved","degrees",j,"points",d8],e1,u.X),f3)
return j}catch(f2){j=u.N
j=B.h.X(A.bu(["status","unsolved"],j,j),f3)
return j}},
iS(){var t,s=new A.e7()
if(typeof s=="function")A.a1(A.p("Attempting to rewrap a JS function."))
t=function(a,b){return function(c){return a(b,c,arguments.length)}}(A.hW,s)
t[$.eL()]=s
v.G.solveBrickwrightOutline=t},
eh:function eh(a){this.a=a},
ec:function ec(a){this.a=a},
ed:function ed(a){this.a=a},
ee:function ee(a,b,c){this.a=a
this.b=b
this.c=c},
ef:function ef(a){this.a=a},
eb:function eb(){},
eg:function eg(){},
e7:function e7(){},
fO(a){return v.mangledGlobalNames[a]},
iY(a){throw A.y(A.f2(a),new Error())},
b8(){throw A.y(A.hm(""),new Error())},
eJ(){throw A.y(A.hl(""),new Error())},
iZ(){throw A.y(A.f2(""),new Error())},
hW(a,b,c){u.Z.a(a)
if(A.m(c)>=1)return a.$1(b)
return a.$0()},
fK(a,b,c){A.ix(c,u.H,"T","max")
return Math.max(c.a(a),c.a(b))}},B={}
var w=[A,J,B]
var $={}
A.eq.prototype={}
J.ck.prototype={
O(a,b){return a===b},
gA(a){return A.cr(a)},
i(a){return"Instance of '"+A.cs(a)+"'"},
gM(a){return A.aj(A.eA(this))}}
J.bn.prototype={
i(a){return String(a)},
a8(a,b){A.fr(b)
return b&&a},
gA(a){return a?519018:218159},
gM(a){return A.aj(u.y)},
$iI:1,
$it:1}
J.bo.prototype={
O(a,b){return null==b},
i(a){return"null"},
gA(a){return 0},
$iI:1}
J.bq.prototype={$iO:1}
J.aq.prototype={
gA(a){return 0},
i(a){return String(a)}}
J.cq.prototype={}
J.au.prototype={}
J.a7.prototype={
i(a){var t=a[$.fQ()]
if(t==null)t=a[$.eL()]
if(t==null)return this.be(a)
return"JavaScript function for "+J.c0(t)},
$ia6:1}
J.aU.prototype={
gA(a){return 0},
i(a){return String(a)}}
J.aW.prototype={
gA(a){return 0},
i(a){return String(a)}}
J.l.prototype={
k(a,b){A.x(a).c.a(b)
a.$flags&1&&A.n(a,29)
a.push(b)},
N(a,b){A.x(a).h("f<1>").a(b)
a.$flags&1&&A.n(a,"addAll",2)
this.bo(a,b)
return},
bo(a,b){var t,s
u.b.a(b)
t=b.length
if(t===0)return
if(a===b)throw A.b(A.N(a))
for(s=0;s<t;++s)a.push(b[s])},
b1(a,b,c){var t=A.x(a)
return new A.ac(a,t.C(c).h("1(2)").a(b),t.h("@<1>").C(c).h("ac<1,2>"))},
c4(a,b){var t,s=A.aa(a.length,"",!1,u.N)
for(t=0;t<a.length;++t)this.n(s,t,A.k(a[t]))
return s.join(b)},
b5(a,b){return A.cw(a,0,A.dZ(b,"count",u.S),A.x(a).c)},
a4(a,b,c,d){var t,s,r
d.a(b)
A.x(a).C(d).h("1(1,2)").a(c)
t=a.length
for(s=b,r=0;r<t;++r){s=c.$2(s,a[r])
if(a.length!==t)throw A.b(A.N(a))}return s},
J(a,b){if(!(b>=0&&b<a.length))return A.a(a,b)
return a[b]},
gaX(a){if(a.length>0)return a[0]
throw A.b(A.dd())},
P(a,b){var t,s
A.x(a).h("t(1)").a(b)
t=a.length
for(s=0;s<t;++s){if(b.$1(a[s]))return!0
if(a.length!==t)throw A.b(A.N(a))}return!1},
ba(a,b){var t,s,r,q,p,o=A.x(a)
o.h("e(1,1)?").a(b)
a.$flags&2&&A.n(a,"sort")
t=a.length
if(t<2)return
if(t===2){s=a[0]
r=a[1]
o=b.$2(s,r)
if(typeof o!=="number")return o.aB()
if(o>0){a[0]=r
a[1]=s}return}q=0
if(o.c.b(null))for(p=0;p<a.length;++p)if(a[p]===void 0){a[p]=null;++q}a.sort(A.iy(b,2))
if(q>0)this.bE(a,q)},
bE(a,b){var t,s=a.length
for(;t=s-1,s>0;s=t)if(a[t]===null){a[t]=void 0;--b
if(b===0)break}},
aY(a,b){var t,s=a.length
if(0>=s)return-1
for(t=0;t<s;++t){if(!(t<a.length))return A.a(a,t)
if(J.am(a[t],b))return t}return-1},
gH(a){return a.length===0},
gb0(a){return a.length!==0},
i(a){return A.ep(a,"[","]")},
gv(a){return new J.aA(a,a.length,A.x(a).h("aA<1>"))},
gA(a){return A.cr(a)},
gm(a){return a.length},
j(a,b){A.m(b)
if(!(b>=0&&b<a.length))throw A.b(A.cH(a,b))
return a[b]},
n(a,b,c){A.x(a).c.a(c)
a.$flags&2&&A.n(a)
if(!(b>=0&&b<a.length))throw A.b(A.cH(a,b))
a[b]=c},
c_(a,b){var t
A.x(a).h("t(1)").a(b)
if(0>=a.length)return-1
for(t=0;t<a.length;++t)if(b.$1(a[t]))return t
return-1},
$if:1,
$ih:1}
J.cl.prototype={
cg(a){var t,s,r
if(!Array.isArray(a))return null
t=a.$flags|0
if((t&4)!==0)s="const, "
else if((t&2)!==0)s="unmodifiable, "
else s=(t&1)!==0?"fixed, ":""
r="Instance of '"+A.cs(a)+"'"
if(s==="")return r
return r+" ("+s+"length: "+a.length+")"}}
J.de.prototype={}
J.aA.prototype={
gt(){var t=this.d
return t==null?this.$ti.c.a(t):t},
p(){var t,s=this,r=s.a,q=r.length
if(s.b!==q){r=A.j(r)
throw A.b(r)}t=s.c
if(t>=q){s.d=null
return!1}s.d=r[t]
s.c=t+1
return!0},
$iL:1}
J.aD.prototype={
a3(a,b){var t
A.a_(b)
if(a<b)return-1
else if(a>b)return 1
else if(a===b){if(a===0){t=this.gav(b)
if(this.gav(a)===t)return 0
if(this.gav(a))return-1
return 1}return 0}else if(isNaN(a)){if(isNaN(b))return 0
return 1}else return-1},
gav(a){return a===0?1/a<0:a<0},
aV(a){return Math.abs(a)},
bZ(a){var t,s
if(a>=0){if(a<=2147483647)return a|0}else if(a>=-2147483648){t=a|0
return a===t?t:t-1}s=Math.floor(a)
if(isFinite(s))return s
throw A.b(A.cA(""+a+".floor()"))},
ap(a,b,c){if(this.a3(b,c)>0)throw A.b(A.fG(b))
if(this.a3(a,b)<0)return b
if(this.a3(a,c)>0)return c
return a},
i(a){if(a===0&&1/a<0)return"-0.0"
else return""+a},
gA(a){var t,s,r,q,p=a|0
if(a===p)return p&536870911
t=Math.abs(a)
s=Math.log(t)/0.6931471805599453|0
r=Math.pow(2,s)
q=t<1?t/r:r/t
return((q*9007199254740992|0)+(q*3542243181176521|0))*599197+s*1259&536870911},
b8(a,b){var t=a%b
if(t===0)return 0
if(t>0)return t
return t+b},
an(a,b){return(a|0)===a?a/b|0:this.bL(a,b)},
bL(a,b){var t=a/b
if(t>=-2147483648&&t<=2147483647)return t|0
if(t>0){if(t!==1/0)return Math.floor(t)}else if(t>-1/0)return Math.ceil(t)
throw A.b(A.cA("Result of truncating division is "+A.k(t)+": "+A.k(a)+" ~/ "+b))},
aS(a,b){var t
if(a>0)t=this.bH(a,b)
else{t=b>31?31:b
t=a>>t>>>0}return t},
bH(a,b){return b>31?0:a>>>b},
gM(a){return A.aj(u.H)},
$ii:1,
$ial:1}
J.aT.prototype={
aV(a){return Math.abs(a)},
gM(a){return A.aj(u.S)},
$iI:1,
$ie:1}
J.bp.prototype={
gM(a){return A.aj(u.i)},
$iI:1}
J.aE.prototype={
bb(a,b){var t=b.length
if(t>a.length)return!1
return b===a.substring(0,t)},
Z(a,b,c){return a.substring(b,A.es(b,c,a.length))},
bd(a,b){return this.Z(a,b,null)},
l(a,b){var t,s
if(0>=b)return""
if(b===1||a.length===0)return a
if(b!==b>>>0)throw A.b(B.J)
for(t=a,s="";;){if((b&1)===1)s=t+s
b=b>>>1
if(b===0)break
t+=t}return s},
c6(a,b,c){var t=b-a.length
if(t<=0)return a
return this.l(c,t)+a},
i(a){return a},
gA(a){var t,s,r
for(t=a.length,s=0,r=0;r<t;++r){s=s+a.charCodeAt(r)&536870911
s=s+((s&524287)<<10)&536870911
s^=s>>6}s=s+((s&67108863)<<3)&536870911
s^=s>>11
return s+((s&16383)<<15)&536870911},
gM(a){return A.aj(u.N)},
gm(a){return a.length},
j(a,b){A.m(b)
if(b>=a.length)throw A.b(A.cH(a,b))
return a[b]},
$iI:1,
$if6:1,
$io:1}
A.aX.prototype={
i(a){return"LateInitializationError: "+this.a}}
A.dt.prototype={}
A.bg.prototype={}
A.Q.prototype={
gv(a){var t=this
return new A.a9(t,t.gm(t),A.r(t).h("a9<Q.E>"))},
gH(a){return this.gm(this)===0}}
A.bI.prototype={
gbu(){var t=J.A(this.a),s=this.c
if(s==null||s>t)return t
return s},
gbJ(){var t=J.A(this.a),s=this.b
if(s>t)return t
return s},
gm(a){var t,s=J.A(this.a),r=this.b
if(r>=s)return 0
t=this.c
if(t==null||t>=s)return s-r
return t-r},
J(a,b){var t=this,s=t.gbJ()+b
if(b<0||s>=t.gbu())throw A.b(A.en(b,t.gm(0),t,"index"))
return J.eP(t.a,s)},
cf(a,b){var t,s,r,q=this,p=q.b,o=q.a,n=J.cI(o),m=n.gm(o),l=q.c
if(l!=null&&l<m)m=l
t=m-p
if(t<=0){o=q.$ti.c
return b?J.f0(0,o):J.f_(0,o)}s=A.aa(t,n.J(o,p),b,q.$ti.c)
for(r=1;r<t;++r){B.a.n(s,r,n.J(o,p+r))
if(n.gm(o)<m)throw A.b(A.N(q))}return s},
ce(a){return this.cf(0,!0)}}
A.a9.prototype={
gt(){var t=this.d
return t==null?this.$ti.c.a(t):t},
p(){var t,s=this,r=s.a,q=J.cI(r),p=q.gm(r)
if(s.b!==p)throw A.b(A.N(r))
t=s.c
if(t>=p){s.d=null
return!1}s.d=q.J(r,t);++s.c
return!0},
$iL:1}
A.ac.prototype={
gm(a){return J.A(this.a)},
J(a,b){return this.b.$1(J.eP(this.a,b))}}
A.ag.prototype={
gv(a){return new A.bM(J.b9(this.a),this.b,this.$ti.h("bM<1>"))}}
A.bM.prototype={
p(){var t,s
for(t=this.a,s=this.b;t.p();)if(s.$1(t.gt()))return!0
return!1},
gt(){return this.a.gt()},
$iL:1}
A.X.prototype={
sm(a,b){throw A.b(A.cA("Cannot change the length of a fixed-length list"))},
k(a,b){A.E(a).h("X.E").a(b)
throw A.b(A.cA("Cannot add to a fixed-length list"))}}
A.aL.prototype={$r:"+(1,2,3)",$s:1}
A.bb.prototype={}
A.ba.prototype={
gH(a){return this.b.length===0},
i(a){return A.dl(this)},
$iR:1}
A.bd.prototype={
gm(a){return this.b.length},
gbx(){var t=this.$keys
if(t==null){t=Object.keys(this.a)
this.$keys=t}return t},
G(a){if(typeof a!="string")return!1
if("__proto__"===a)return!1
return this.a.hasOwnProperty(a)},
j(a,b){if(!this.G(b))return null
return this.b[this.a[b]]},
K(a,b){var t,s,r,q
this.$ti.h("~(1,2)").a(b)
t=this.gbx()
s=this.b
for(r=t.length,q=0;q<r;++q)b.$2(t[q],s[q])}}
A.bN.prototype={
gt(){var t=this.d
return t==null?this.$ti.c.a(t):t},
p(){var t=this,s=t.c
if(s>=t.b){t.d=null
return!1}t.d=t.a[s]
t.c=s+1
return!0},
$iL:1}
A.bc.prototype={
k(a,b){A.r(this).c.a(b)
A.eW()},
b4(a,b){A.eW()}}
A.be.prototype={
gm(a){return this.b},
gv(a){var t,s=this,r=s.$keys
if(r==null){r=Object.keys(s.a)
s.$keys=r}t=r
return new A.bN(t,t.length,s.$ti.h("bN<1>"))}}
A.cj.prototype={
O(a,b){if(b==null)return!1
return b instanceof A.aS&&this.a.O(0,b.a)&&A.eF(this)===A.eF(b)},
gA(a){return A.f5(this.a,A.eF(this),B.o,B.o)},
i(a){var t=B.a.c4([A.aj(this.$ti.c)],", ")
return this.a.i(0)+" with "+("<"+t+">")}}
A.aS.prototype={
$2(a,b){return this.a.$1$2(a,b,this.$ti.y[0])},
$S(){return A.iP(A.e_(this.a),this.$ti)}}
A.dp.prototype={
$0(){return B.m.bZ(1000*this.a.now())},
$S:2}
A.bF.prototype={}
A.dw.prototype={
L(a){var t,s,r=this,q=new RegExp(r.a).exec(a)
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
A.bD.prototype={
i(a){return"Null check operator used on a null value"}}
A.cn.prototype={
i(a){var t,s=this,r="NoSuchMethodError: method not found: '",q=s.b
if(q==null)return"NoSuchMethodError: "+s.a
t=s.c
if(t==null)return r+q+"' ("+s.a+")"
return r+q+"' on '"+t+"' ("+s.a+")"}}
A.cz.prototype={
i(a){var t=this.a
return t.length===0?"Error":"Error: "+t}}
A.dn.prototype={
i(a){return"Throw of null ('"+(this.a===null?"null":"undefined")+"' from JavaScript)"}}
A.H.prototype={
i(a){var t=this.constructor,s=t==null?null:t.name
return"Closure '"+A.fP(s==null?"unknown":s)+"'"},
$ia6:1,
gck(){return this},
$C:"$1",
$R:1,
$D:null}
A.c4.prototype={$C:"$0",$R:0}
A.c5.prototype={$C:"$2",$R:2}
A.cx.prototype={}
A.cv.prototype={
i(a){var t=this.$static_name
if(t==null)return"Closure of unknown static method"
return"Closure '"+A.fP(t)+"'"}}
A.aR.prototype={
O(a,b){if(b==null)return!1
if(this===b)return!0
if(!(b instanceof A.aR))return!1
return this.$_target===b.$_target&&this.a===b.a},
gA(a){return(A.fL(this.a)^A.cr(this.$_target))>>>0},
i(a){return"Closure '"+this.$_name+"' of "+("Instance of '"+A.cs(this.a)+"'")}}
A.ct.prototype={
i(a){return"RuntimeError: "+this.a}}
A.a8.prototype={
gm(a){return this.a},
gH(a){return this.a===0},
gY(){return new A.P(this,A.r(this).h("P<1>"))},
G(a){var t,s
if(typeof a=="string"){t=this.b
if(t==null)return!1
return t[a]!=null}else if(typeof a=="number"&&(a&0x3fffffff)===a){s=this.c
if(s==null)return!1
return s[a]!=null}else return this.c0(a)},
c0(a){var t=this.d
if(t==null)return!1
return this.ar(this.aJ(t,a),a)>=0},
j(a,b){var t,s,r,q,p=null
if(typeof b=="string"){t=this.b
if(t==null)return p
s=t[b]
r=s==null?p:s.b
return r}else if(typeof b=="number"&&(b&0x3fffffff)===b){q=this.c
if(q==null)return p
s=q[b]
r=s==null?p:s.b
return r}else return this.c1(b)},
c1(a){var t,s,r=this.d
if(r==null)return null
t=this.aJ(r,a)
s=this.ar(t,a)
if(s<0)return null
return t[s].b},
n(a,b,c){var t,s,r=this,q=A.r(r)
q.c.a(b)
q.y[1].a(c)
if(typeof b=="string"){t=r.b
r.aF(t==null?r.b=r.ai():t,b,c)}else if(typeof b=="number"&&(b&0x3fffffff)===b){s=r.c
r.aF(s==null?r.c=r.ai():s,b,c)}else r.c2(b,c)},
c2(a,b){var t,s,r,q,p=this,o=A.r(p)
o.c.a(a)
o.y[1].a(b)
t=p.d
if(t==null)t=p.d=p.ai()
s=p.aZ(a)
r=t[s]
if(r==null)t[s]=[p.aj(a,b)]
else{q=p.ar(r,a)
if(q>=0)r[q].b=b
else r.push(p.aj(a,b))}},
a6(a,b){var t,s,r=this,q=A.r(r)
q.c.a(a)
q.h("2()").a(b)
if(r.G(a)){t=r.j(0,a)
return t==null?q.y[1].a(t):t}s=b.$0()
r.n(0,a,s)
return s},
K(a,b){var t,s,r=this
A.r(r).h("~(1,2)").a(b)
t=r.e
s=r.r
while(t!=null){b.$2(t.a,t.b)
if(s!==r.r)throw A.b(A.N(r))
t=t.c}},
aF(a,b,c){var t,s=A.r(this)
s.c.a(b)
s.y[1].a(c)
t=a[b]
if(t==null)a[b]=this.aj(b,c)
else t.b=c},
aj(a,b){var t=this,s=A.r(t),r=new A.di(s.c.a(a),s.y[1].a(b))
if(t.e==null)t.e=t.f=r
else t.f=t.f.c=r;++t.a
t.r=t.r+1&1073741823
return r},
aZ(a){return J.U(a)&1073741823},
aJ(a,b){return a[this.aZ(b)]},
ar(a,b){var t,s
if(a==null)return-1
t=a.length
for(s=0;s<t;++s)if(J.am(a[s].a,b))return s
return-1},
i(a){return A.dl(this)},
ai(){var t=Object.create(null)
t["<non-identifier-key>"]=t
delete t["<non-identifier-key>"]
return t},
$if3:1}
A.di.prototype={}
A.P.prototype={
gm(a){return this.a.a},
gH(a){return this.a.a===0},
gv(a){var t=this.a
return new A.bs(t,t.r,t.e,this.$ti.h("bs<1>"))}}
A.bs.prototype={
gt(){return this.d},
p(){var t,s=this,r=s.a
if(s.b!==r.r)throw A.b(A.N(r))
t=s.c
if(t==null){s.d=null
return!1}else{s.d=t.a
s.c=t.c
return!0}},
$iL:1}
A.Y.prototype={
gm(a){return this.a.a},
gv(a){var t=this.a
return new A.bt(t,t.r,t.e,this.$ti.h("bt<1>"))}}
A.bt.prototype={
gt(){return this.d},
p(){var t,s=this,r=s.a
if(s.b!==r.r)throw A.b(A.N(r))
t=s.c
if(t==null){s.d=null
return!1}else{s.d=t.b
s.c=t.c
return!0}},
$iL:1}
A.e3.prototype={
$1(a){return this.a(a)},
$S:3}
A.e4.prototype={
$2(a,b){return this.a(a,b)},
$S:8}
A.e5.prototype={
$1(a){return this.a(A.ah(a))},
$S:9}
A.aK.prototype={
i(a){return this.aT(!1)},
aT(a){var t,s,r,q,p,o=this.bv(),n=this.aK(),m=(a?"Record ":"")+"("
for(t=o.length,s="",r=0;r<t;++r,s=", "){m+=s
q=o[r]
if(typeof q=="string")m=m+q+": "
if(!(r<n.length))return A.a(n,r)
p=n[r]
m=a?m+A.f8(p):m+A.k(p)}m+=")"
return m.charCodeAt(0)==0?m:m},
bv(){var t,s=this.$s
while($.dI.length<=s)B.a.k($.dI,null)
t=$.dI[s]
if(t==null){t=this.bs()
B.a.n($.dI,s,t)}return t},
bs(){var t,s,r,q=this.$r,p=q.indexOf("("),o=q.substring(1,p),n=q.substring(p),m=n==="()"?0:n.replace(/[^,]/g,"").length+1,l=u.K,k=J.cm(m,l)
for(t=0;t<m;++t)k[t]=t
if(o!==""){s=o.split(",")
t=s.length
for(r=m;t>0;){--r;--t
B.a.n(k,r,s[t])}}return A.B(k,l)}}
A.b2.prototype={
aK(){return[this.a,this.b,this.c]},
O(a,b){var t=this
if(b==null)return!1
return b instanceof A.b2&&t.$s===b.$s&&J.am(t.a,b.a)&&J.am(t.b,b.b)&&J.am(t.c,b.c)},
gA(a){var t=this
return A.f5(t.$s,t.a,t.b,t.c)}}
A.b_.prototype={
gM(a){return B.a3},
$iI:1}
A.bB.prototype={
bw(a,b,c,d){var t=A.ad(b,0,c,d,null)
throw A.b(t)},
aG(a,b,c,d){if(b>>>0!==b||b>c)this.bw(a,b,c,d)}}
A.a3.prototype={
gm(a){return a.length},
bG(a,b,c,d,e){var t,s,r=a.length
this.aG(a,b,r,"start")
this.aG(a,c,r,"end")
if(b>c)throw A.b(A.ad(b,0,c,null,null))
t=c-b
s=d.length
if(s-e<t)throw A.b(A.ae("Not enough elements"))
if(e!==0||s!==t)d=d.subarray(e,e+t)
a.set(d,b)},
$iaV:1}
A.bz.prototype={
j(a,b){A.m(b)
A.ey(b,a,a.length)
return a[b]},
n(a,b,c){A.ay(c)
a.$flags&2&&A.n(a)
A.ey(b,a,a.length)
a[b]=c},
a9(a,b,c,d){u.l.a(d)
a.$flags&2&&A.n(a,5)
this.bG(a,b,c,d,0)
return},
$if:1,
$ih:1}
A.bA.prototype={
a9(a,b,c,d){u.Y.a(d)
a.$flags&2&&A.n(a,5)
this.bf(a,b,c,d,0)},
$if:1,
$ih:1}
A.bx.prototype={
gM(a){return B.a4},
$iI:1,
$iC:1}
A.by.prototype={
gM(a){return B.a5},
j(a,b){A.m(b)
A.ey(b,a,a.length)
return a[b]},
$iI:1,
$ieo:1}
A.bO.prototype={}
A.bP.prototype={}
A.bQ.prototype={}
A.bR.prototype={}
A.Z.prototype={
h(a){return A.bX(v.typeUniverse,this,a)},
C(a){return A.fo(v.typeUniverse,this,a)}}
A.cC.prototype={}
A.dQ.prototype={
i(a){return A.J(this.a,null)}}
A.cB.prototype={
i(a){return this.a}}
A.b3.prototype={}
A.aN.prototype={
gt(){var t=this.b
return t==null?this.$ti.c.a(t):t},
bF(a,b){var t,s,r
a=A.m(a)
b=b
t=this.a
for(;;)try{s=t(this,a,b)
return s}catch(r){b=r
a=1}},
p(){var t,s,r,q,p=this,o=null,n=0
for(;;){t=p.d
if(t!=null)try{if(t.p()){p.b=t.gt()
return!0}else p.d=null}catch(s){o=s
n=1
p.d=null}r=p.bF(n,o)
if(1===r)return!0
if(0===r){p.b=null
q=p.e
if(q==null||q.length===0){p.a=A.fi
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
p.a=A.fi
throw o
return!1}if(0>=q.length)return A.a(q,-1)
p.a=q.pop()
n=1
continue}throw A.b(A.ae("sync*"))}return!1},
ao(a){var t,s,r=this
if(a instanceof A.aw){t=a.a()
s=r.e
if(s==null)s=r.e=[]
B.a.k(s,r.a)
r.a=t
return 2}else{r.d=J.b9(a)
return 2}},
$iL:1}
A.aw.prototype={
gv(a){return new A.aN(this.a(),this.$ti.h("aN<1>"))}}
A.aH.prototype={
gv(a){var t=this,s=new A.aI(t,t.r,A.r(t).h("aI<1>"))
s.c=t.e
return s},
gm(a){return this.a},
aq(a,b){var t
if((b&1073741823)===b){t=this.c
if(t==null)return!1
return u.g.a(t[b])!=null}else return this.bt(b)},
bt(a){var t=this.d
if(t==null)return!1
return this.ah(t[this.ac(a)],a)>=0},
k(a,b){var t,s,r=this
A.r(r).c.a(b)
if(typeof b=="string"&&b!=="__proto__"){t=r.b
return r.aH(t==null?r.b=A.ev():t,b)}else if(typeof b=="number"&&(b&1073741823)===b){s=r.c
return r.aH(s==null?r.c=A.ev():s,b)}else return r.bq(b)},
bq(a){var t,s,r,q=this
A.r(q).c.a(a)
t=q.d
if(t==null)t=q.d=A.ev()
s=q.ac(a)
r=t[s]
if(r==null)t[s]=[q.ab(a)]
else{if(q.ah(r,a)>=0)return!1
r.push(q.ab(a))}return!0},
b4(a,b){var t=this
if(typeof b=="string"&&b!=="__proto__")return t.aR(t.b,b)
else if(typeof b=="number"&&(b&1073741823)===b)return t.aR(t.c,b)
else return t.bD(b)},
bD(a){var t,s,r,q,p=this,o=p.d
if(o==null)return!1
t=p.ac(a)
s=o[t]
r=p.ah(s,a)
if(r<0)return!1
q=s.splice(r,1)[0]
if(0===s.length)delete o[t]
p.aU(q)
return!0},
aH(a,b){A.r(this).c.a(b)
if(u.g.a(a[b])!=null)return!1
a[b]=this.ab(b)
return!0},
aR(a,b){var t
if(a==null)return!1
t=u.g.a(a[b])
if(t==null)return!1
this.aU(t)
delete a[b]
return!0},
aM(){this.r=this.r+1&1073741823},
ab(a){var t,s=this,r=new A.cF(A.r(s).c.a(a))
if(s.e==null)s.e=s.f=r
else{t=s.f
t.toString
r.c=t
s.f=t.b=r}++s.a
s.aM()
return r},
aU(a){var t=this,s=a.c,r=a.b
if(s==null)t.e=r
else s.b=r
if(r==null)t.f=s
else r.c=s;--t.a
t.aM()},
ac(a){return J.U(a)&1073741823},
ah(a,b){var t,s
if(a==null)return-1
t=a.length
for(s=0;s<t;++s)if(J.am(a[s].a,b))return s
return-1}}
A.cF.prototype={}
A.aI.prototype={
gt(){var t=this.d
return t==null?this.$ti.c.a(t):t},
p(){var t=this,s=t.c,r=t.a
if(t.b!==r.r)throw A.b(A.N(r))
else if(s==null){t.d=null
return!1}else{t.d=t.$ti.h("1?").a(s.a)
t.c=s.b
return!0}},
$iL:1}
A.dj.prototype={
$2(a,b){this.a.n(0,this.b.a(a),this.c.a(b))},
$S:10}
A.w.prototype={
gv(a){return new A.a9(a,a.length,A.E(a).h("a9<w.E>"))},
J(a,b){if(!(b>=0&&b<a.length))return A.a(a,b)
return a[b]},
gH(a){return a.length===0},
gb0(a){return a.length!==0},
bY(a,b){var t,s,r
A.E(a).h("t(w.E)").a(b)
t=a.length
for(s=t,r=0;r<t;++r){if(!(r<s))return A.a(a,r)
if(!b.$1(a[r]))return!1
s=a.length
if(t!==s)throw A.b(A.N(a))}return!0},
P(a,b){var t,s,r
A.E(a).h("t(w.E)").a(b)
t=a.length
for(s=t,r=0;r<t;++r){if(!(r<s))return A.a(a,r)
if(b.$1(a[r]))return!0
s=a.length
if(t!==s)throw A.b(A.N(a))}return!1},
b1(a,b,c){var t=A.E(a)
return new A.ac(a,t.C(c).h("1(w.E)").a(b),t.h("@<w.E>").C(c).h("ac<1,2>"))},
a4(a,b,c,d){var t,s,r,q
d.a(b)
A.E(a).C(d).h("1(1,w.E)").a(c)
t=a.length
for(s=t,r=b,q=0;q<t;++q){if(!(q<s))return A.a(a,q)
r=c.$2(r,a[q])
s=a.length
if(t!==s)throw A.b(A.N(a))}return r},
b5(a,b){return A.cw(a,0,A.dZ(b,"count",u.S),A.E(a).h("w.E"))},
k(a,b){var t
A.E(a).h("w.E").a(b)
t=a.length
this.sm(a,t+1)
if(!(t<a.length))return A.a(a,t)
a[t]=b},
U(a,b,c,d){var t,s
A.E(a).h("w.E?").a(d)
t=a.length
A.es(b,c,t)
for(s=b;s<c;++s){if(!(s<t))return A.a(a,s)
a[s]=d}},
aC(a,b,c,d,e){var t,s,r,q,p,o
A.E(a).h("f<w.E>").a(d)
t=a.length
A.es(b,c,t)
s=c-b
if(s===0)return
A.ds(e,"skipCount")
r=d.length
if(e+s>r)throw A.b(A.ae("Too few elements"))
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
a9(a,b,c,d){return this.aC(a,b,c,d,0)},
I(a,b,c){A.E(a).h("f<w.E>").a(c)
this.a9(a,b,b+c.length,c)},
i(a){return A.ep(a,"[","]")}}
A.S.prototype={
K(a,b){var t,s,r,q=A.r(this)
q.h("~(S.K,S.V)").a(b)
for(t=this.gY(),t=t.gv(t),q=q.h("S.V");t.p();){s=t.gt()
r=this.j(0,s)
b.$2(s,r==null?q.a(r):r)}},
gm(a){var t=this.gY()
return t.gm(t)},
gH(a){var t=this.gY()
return t.gH(t)},
i(a){return A.dl(this)},
$iR:1}
A.dm.prototype={
$2(a,b){var t,s=this.a
if(!s.a)this.b.a+=", "
s.a=!1
s=this.b
t=A.k(a)
s.a=(s.a+=t)+": "
t=A.k(b)
s.a+=t},
$S:4}
A.bY.prototype={}
A.aZ.prototype={
j(a,b){return this.a.j(0,b)},
K(a,b){this.a.K(0,this.$ti.h("~(1,2)").a(b))},
gH(a){return this.a.a===0},
gm(a){return this.a.a},
i(a){return A.dl(this.a)},
$iR:1}
A.bK.prototype={}
A.as.prototype={
N(a,b){var t
for(t=J.b9(A.r(this).h("f<1>").a(b));t.p();)this.k(0,t.gt())},
cc(a){var t,s,r
for(t=A.fe(a,a.r,A.r(a).c),s=t.$ti.c;t.p();){r=t.d
this.b4(0,r==null?s.a(r):r)}},
i(a){return A.ep(this,"{","}")},
$if:1,
$iar:1}
A.bT.prototype={}
A.b4.prototype={}
A.cD.prototype={
j(a,b){var t,s=this.b
if(s==null)return this.c.j(0,b)
else if(typeof b!="string")return null
else{t=s[b]
return typeof t=="undefined"?this.bC(b):t}},
gm(a){return this.b==null?this.c.a:this.a1().length},
gH(a){return this.gm(0)===0},
gY(){if(this.b==null){var t=this.c
return new A.P(t,A.r(t).h("P<1>"))}return new A.cE(this)},
K(a,b){var t,s,r,q,p=this
u.cQ.a(b)
if(p.b==null)return p.c.K(0,b)
t=p.a1()
for(s=0;s<t.length;++s){r=t[s]
q=p.b[r]
if(typeof q=="undefined"){q=A.dU(p.a[r])
p.b[r]=q}b.$2(r,q)
if(t!==p.c)throw A.b(A.N(p))}},
a1(){var t=u.aL.a(this.c)
if(t==null)t=this.c=A.d(Object.keys(this.a),u.s)
return t},
bC(a){var t
if(!Object.prototype.hasOwnProperty.call(this.a,a))return null
t=A.dU(this.a[a])
return this.b[a]=t}}
A.cE.prototype={
gm(a){return this.a.gm(0)},
J(a,b){var t=this.a
if(t.b==null)t=t.gY().J(0,b)
else{t=t.a1()
if(!(b>=0&&b<t.length))return A.a(t,b)
t=t[b]}return t},
gv(a){var t=this.a
if(t.b==null){t=t.gY()
t=t.gv(t)}else{t=t.a1()
t=new J.aA(t,t.length,A.x(t).h("aA<1>"))}return t}}
A.c6.prototype={}
A.c8.prototype={}
A.br.prototype={
i(a){var t=A.cb(this.a)
return(this.b!=null?"Converting object to an encodable object failed:":"Converting object did not return an encodable object:")+" "+t}}
A.co.prototype={
i(a){return"Cyclic error in JSON stringify"}}
A.df.prototype={
bQ(a,b){var t=A.im(a,this.gbR().a)
return t},
X(a,b){var t=A.hx(a,this.gbV().b,null)
return t},
gbV(){return B.Z},
gbR(){return B.Y}}
A.dh.prototype={}
A.dg.prototype={}
A.dE.prototype={
b7(a){var t,s,r,q,p,o,n=a.length
for(t=this.c,s=0,r=0;r<n;++r){q=a.charCodeAt(r)
if(q>92){if(q>=55296){p=q&64512
if(p===55296){o=r+1
o=!(o<n&&(a.charCodeAt(o)&64512)===56320)}else o=!1
if(!o)if(p===56320){p=r-1
p=!(p>=0&&(a.charCodeAt(p)&64512)===55296)}else p=!1
else p=!0
if(p){if(r>s)t.a+=B.i.Z(a,s,r)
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
t.a+=p}}continue}if(q<32){if(r>s)t.a+=B.i.Z(a,s,r)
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
break}}else if(q===34||q===92){if(r>s)t.a+=B.i.Z(a,s,r)
s=r+1
p=A.D(92)
t.a+=p
p=A.D(q)
t.a+=p}}if(s===0)t.a+=a
else if(s<n)t.a+=B.i.Z(a,s,n)},
aa(a){var t,s,r,q
for(t=this.a,s=t.length,r=0;r<s;++r){q=t[r]
if(a==null?q==null:a===q)throw A.b(new A.co(a,null))}B.a.k(t,a)},
a7(a){var t,s,r,q,p=this
if(p.b6(a))return
p.aa(a)
try{t=p.b.$1(a)
if(!p.b6(t)){r=A.f1(a,null,p.gaP())
throw A.b(r)}r=p.a
if(0>=r.length)return A.a(r,-1)
r.pop()}catch(q){s=A.eK(q)
r=A.f1(a,s,p.gaP())
throw A.b(r)}},
b6(a){var t,s,r=this
if(typeof a=="number"){if(!isFinite(a))return!1
r.c.a+=B.m.i(a)
return!0}else if(a===!0){r.c.a+="true"
return!0}else if(a===!1){r.c.a+="false"
return!0}else if(a==null){r.c.a+="null"
return!0}else if(typeof a=="string"){t=r.c
t.a+='"'
r.b7(a)
t.a+='"'
return!0}else if(u.j.b(a)){r.aa(a)
r.ci(a)
t=r.a
if(0>=t.length)return A.a(t,-1)
t.pop()
return!0}else if(u.f.b(a)){r.aa(a)
s=r.cj(a)
t=r.a
if(0>=t.length)return A.a(t,-1)
t.pop()
return s}else return!1},
ci(a){var t,s=this.c
s.a+="["
if(J.h4(a)){if(0>=a.length)return A.a(a,0)
this.a7(a[0])
for(t=1;t<a.length;++t){s.a+=","
this.a7(a[t])}}s.a+="]"},
cj(a){var t,s,r,q,p,o,n=this,m={}
if(a.gH(a)){n.c.a+="{}"
return!0}t=a.gm(a)*2
s=A.aa(t,null,!1,u.X)
r=m.a=0
m.b=!0
a.K(0,new A.dF(m,s))
if(!m.b)return!1
q=n.c
q.a+="{"
for(p='"';r<t;r+=2,p=',"'){q.a+=p
n.b7(A.ah(s[r]))
q.a+='":'
o=r+1
if(!(o<t))return A.a(s,o)
n.a7(s[o])}q.a+="}"
return!0}}
A.dF.prototype={
$2(a,b){var t,s
if(typeof a!="string")this.a.b=!1
t=this.b
s=this.a
B.a.n(t,s.a++,a)
B.a.n(t,s.a++,b)},
$S:4}
A.dD.prototype={
gaP(){var t=this.c.a
return t.charCodeAt(0)==0?t:t}}
A.ca.prototype={
O(a,b){if(b==null)return!1
return b instanceof A.ca&&this.a===b.a},
gA(a){return B.f.gA(this.a)},
i(a){var t,s,r,q,p,o=this.a,n=B.f.an(o,36e8),m=o%36e8
if(o<0){n=0-n
o=0-m
t="-"}else{o=m
t=""}s=B.f.an(o,6e7)
o%=6e7
r=s<10?"0":""
q=B.f.an(o,1e6)
p=q<10?"0":""
return t+n+":"+r+s+":"+p+q+"."+B.i.c6(B.f.i(o%1e6),6,"0")}}
A.dA.prototype={
i(a){return this.ae()}}
A.u.prototype={}
A.c2.prototype={
i(a){var t=this.a
if(t!=null)return"Assertion failed: "+A.cb(t)
return"Assertion failed"}}
A.bJ.prototype={}
A.a5.prototype={
gag(){return"Invalid argument"+(!this.a?"(s)":"")},
gaf(){return""},
i(a){var t=this,s=t.c,r=s==null?"":" ("+s+")",q=t.d,p=q==null?"":": "+A.k(q),o=t.gag()+r+p
if(!t.a)return o
return o+t.gaf()+": "+A.cb(t.gau())},
gau(){return this.b}}
A.bE.prototype={
gau(){return A.fs(this.b)},
gag(){return"RangeError"},
gaf(){var t,s=this.e,r=this.f
if(s==null)t=r!=null?": Not less than or equal to "+A.k(r):""
else if(r==null)t=": Not greater than or equal to "+A.k(s)
else if(r>s)t=": Not in inclusive range "+A.k(s)+".."+A.k(r)
else t=r<s?": Valid value range is empty":": Only valid value is "+A.k(s)
return t}}
A.bm.prototype={
gau(){return A.m(this.b)},
gag(){return"RangeError"},
gaf(){if(A.m(this.b)<0)return": index must not be negative"
var t=this.f
if(t===0)return": no indices are valid"
return": index should be less than "+t},
gm(a){return this.f}}
A.bL.prototype={
i(a){return"Unsupported operation: "+this.a}}
A.cy.prototype={
i(a){return"UnimplementedError: "+this.a}}
A.bH.prototype={
i(a){return"Bad state: "+this.a}}
A.c7.prototype={
i(a){var t=this.a
if(t==null)return"Concurrent modification during iteration."
return"Concurrent modification during iteration: "+A.cb(t)+"."}}
A.cp.prototype={
i(a){return"Out of Memory"},
$iu:1}
A.bG.prototype={
i(a){return"Stack Overflow"},
$iu:1}
A.dB.prototype={
i(a){return"Exception: "+this.a}}
A.cd.prototype={
i(a){var t=this.a,s=""!==t?"FormatException: "+t:"FormatException"
return s}}
A.f.prototype={
cb(a,b){var t,s
A.r(this).h("f.E(f.E,f.E)").a(b)
t=this.gv(this)
if(!t.p())throw A.b(A.dd())
s=t.gt()
while(t.p())s=b.$2(s,t.gt())
return s},
gm(a){var t,s=this.gv(this)
for(t=0;s.p();)++t
return t},
J(a,b){var t,s
A.ds(b,"index")
t=this.gv(this)
for(s=b;t.p();){if(s===0)return t.gt();--s}throw A.b(A.en(b,b-s,this,"index"))},
i(a){return A.hj(this,"(",")")}}
A.ab.prototype={
i(a){return"MapEntry("+A.k(this.a)+": "+A.k(this.b)+")"}}
A.bC.prototype={
gA(a){return A.q.prototype.gA.call(this,0)},
i(a){return"null"}}
A.q.prototype={$iq:1,
O(a,b){return this===b},
gA(a){return A.cr(this)},
i(a){return"Instance of '"+A.cs(this)+"'"},
gM(a){return A.iJ(this)},
toString(){return this.i(this)}}
A.dv.prototype={
gbU(){var t,s=this.b
if(s==null)s=$.dr.$0()
t=s-this.a
if($.eM()===1e6)return t
return t*1000}}
A.b0.prototype={
gm(a){return this.a.length},
i(a){var t=this.a
return t.charCodeAt(0)==0?t:t},
$ihv:1}
A.v.prototype={
a_(a){var t
if(typeof a=="number"){t=this.b.length
if(t===0)t=$.W()
else t=new Float64Array(t)
return new A.v(a,t)}if(!(a instanceof A.v)||a.b.length!==this.b.length)throw A.b(A.p("Dual operands must have the same local dimension."))
return a},
bM(a,b){var t,s,r,q,p,o=this.b,n=o.length
if(n===0)t=$.W()
else t=new Float64Array(n)
for(s=t.length,r=t.$flags|0,q=0;q<s;++q){if(!(q<n))return A.a(o,q)
p=o[q]
p=p===0?0:b*p
r&2&&A.n(t)
t[q]=p}return new A.v(a,t)},
q(a,b){var t,s,r,q,p,o,n,m,l=this.a_(b),k=this.b,j=k.length
if(j===0)t=$.W()
else t=new Float64Array(j)
for(s=t.length,r=l.b,q=r.length,p=t.$flags|0,o=0;o<s;++o){if(!(o<j))return A.a(k,o)
n=k[o]
if(!(o<q))return A.a(r,o)
m=r[o]
p&2&&A.n(t)
t[o]=n+m}return new A.v(this.a+l.a,t)},
u(a,b){var t,s,r,q,p,o,n,m,l=this.a_(b),k=this.b,j=k.length
if(j===0)t=$.W()
else t=new Float64Array(j)
for(s=t.length,r=l.b,q=r.length,p=t.$flags|0,o=0;o<s;++o){if(!(o<j))return A.a(k,o)
n=k[o]
if(!(o<q))return A.a(r,o)
m=r[o]
p&2&&A.n(t)
t[o]=n-m}return new A.v(this.a-l.a,t)},
l(a,b){var t,s,r,q,p,o,n,m,l,k,j=this.a_(b),i=this.b,h=i.length
if(h===0)t=$.W()
else t=new Float64Array(h)
for(s=t.length,r=j.a,q=this.a,p=j.b,o=p.length,n=t.$flags|0,m=0;m<s;++m){if(!(m<h))return A.a(i,m)
l=i[m]
if(!(m<o))return A.a(p,m)
k=p[m]
n&2&&A.n(t)
t[m]=l*r+q*k}return new A.v(q*r,t)},
aA(a,b){var t,s,r,q,p,o,n,m,l=this.a_(b),k=l.a,j=this.a/k,i=this.b,h=i.length
if(h===0)t=$.W()
else t=new Float64Array(h)
for(s=t.length,r=l.b,q=r.length,p=t.$flags|0,o=0;o<s;++o){if(!(o<h))return A.a(i,o)
n=i[o]
if(!(o<q))return A.a(r,o)
m=r[o]
p&2&&A.n(t)
t[o]=(n-j*m)/k}return new A.v(j,t)},
bP(a1){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b=this.a_(a1),a=this.b,a0=a.length
if(a0===0)t=$.W()
else t=new Float64Array(a0)
s=this.a
r=b.a
q=Math.max(Math.abs(s),Math.abs(r))
if(q===0||!isFinite(q))throw A.b(A.ae("atan2 requires finite coordinates away from the origin."))
p=r/q
o=s/q
n=p*p+o*o
for(m=t.length,l=t.$flags|0,k=b.b,j=k.length,i=0;i<m;++i){if(!(i<a0))return A.a(a,i)
h=a[i]
if(!(i<j))return A.a(k,i)
g=k[i]
f=Math.max(Math.abs(h),Math.abs(g))
if(f===0)continue
e=(p*(h/f)-o*(g/f))/n
d=f/q
if(d==1/0||d==-1/0)c=e*f/q
else c=d===0?e/q*f:e*d
l&2&&A.n(t)
t[i]=c}return new A.v(Math.atan2(s,r),t)},
i(a){return"Dual("+A.k(this.a)+", "+A.k(this.b)+")"}}
A.du.prototype={
bl(a,b,c,d,e){var t,s,r,q,p=this,o=p.a,n=!0,m=p.c,l=m.length
if(l===o+1){t=p.e.length
if(p.d.length===t){if(0>=l)return A.a(m,0)
if(m[0]===0){if(l===0)A.a1(A.dd())
n=l-1
if(!(n>=0))return A.a(m,n)
t=m[n]!==t
n=t}}}if(n)throw A.b(A.p("Invalid sparse Jacobian dimensions."))
for(n=p.c,m=n.length,s=0;s<o;){if(!(s<m))return A.a(n,s)
l=n[s];++s
if(!(s<m))return A.a(n,s)
if(l>n[s])throw A.b(A.p("Sparse row offsets must be nondecreasing."))}for(o=p.d,n=o.length,m=p.b,r=0;r<n;++r){q=o[r]
if(q<0||q>=m)throw A.b(A.p("Sparse Jacobian column out of range."))}},
V(a,b){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e=this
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
R(a,b){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c=this
B.b.U(b,0,c.b,0)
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
b2(a){var t,s,r,q,p,o,n,m,l,k
B.b.U(a,0,this.b,0)
for(t=this.e,s=t.length,r=this.d,q=r.length,p=a.length,o=a.$flags|0,n=0;n<s;++n){if(!(n<q))return A.a(r,n)
m=r[n]
if(!(m>=0&&m<p))return A.a(a,m)
l=a[m]
k=t[n]
o&2&&A.n(a)
a[m]=l+k*k}},
cd(){var t,s,r,q,p,o,n,m,l,k,j,i,h,g=this,f=g.a,e=g.b,d=f*e,c=new Float64Array(d)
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
A.ao.prototype={
ae(){return"GeometryLinearStatus."+this.b}}
A.K.prototype={}
A.c9.prototype={
aD(a8,a9,b0,b1,b2,b3,b4){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7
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
p[m]=l}a1=A.ez(p,r,t,o,1e-14,b4,b2)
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
a6[n]=m}a7=A.eC(a8,a9,b1,b0,a6)
return new A.K(isFinite(a7)&&a7<=Math.max(b3,1e-10)?B.d:B.e,a6,t)},
$ice:1}
A.cu.prototype={
aD(a4,a5,a6,a7,a8,a9,b0){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3
u.F.a(b0)
t=a4.b
s=new Float64Array(t)
r=new Float64Array(t)
a4.R(a5,r)
for(q=0;q<t;++q){p=r[q]
if(!(q<t))return A.a(r,q)
r[q]=-p}o=A.M(r)
if(!isFinite(o))return new A.K(B.e,s,0)
if(o===0)return new A.K(B.d,s,0)
n=new Float64Array(t)
a4.b2(n)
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
l[q]=h}f=A.a4(r,m)
for(h=a5.length,e=0;e<a8;++e){g=b0.$0()
if(g==null?!1:g)return new A.K(B.k,s,e)
a4.V(l,j)
a4.R(j,k)
for(q=0;q<t;++q){g=k[q]
if(!(q<i))return A.a(a7,q)
d=a7[q]
c=l[q]
if(!(q<t))return A.a(k,q)
k[q]=g+a6*d*c}b=A.a4(l,k)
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
if(a0<=a9){if(A.eC(a4,a5,a7,a6,s)<=a9)return new A.K(B.d,s,e+1)
a4.V(s,j)
for(a1=0;a1<p;++a1){g=j[a1]
if(!(a1<h))return A.a(a5,a1)
d=a5[a1]
if(!(a1<p))return A.a(j,a1)
j[a1]=g+d}a4.R(j,r)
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
l[q]=d}f=A.a4(r,m)
continue}for(q=0;q<t;++q){g=r[q]
d=n[q]
if(!(q<t))return A.a(m,q)
m[q]=g/d}a2=A.a4(r,m)
a3=a2/f
for(q=0;q<t;++q){g=m[q]
d=l[q]
if(!(q<t))return A.a(l,q)
l[q]=g+a3*d}f=a2}return new A.K(A.eC(a4,a5,a7,a6,s)<=a9?B.d:B.j,s,e)},
$ice:1}
A.c1.prototype={$ice:1}
A.d7.prototype={}
A.aC.prototype={}
A.e9.prototype={
$4(a,b,c,d){var t,s,r=this,q=new Float64Array(r.a)
r.b.V(a,q)
t=r.c
s=t===0?A.M(q):A.M(q)/t
if(c===B.d)t=!isFinite(s)||s>Math.max(1e-12,r.d*10)
else t=!1
return new A.aC(t?B.e:c,a)},
$3(a,b,c){return this.$4(a,b,c,null)},
$S:11}
A.ea.prototype={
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
A.bS.prototype={}
A.dY.prototype={
$3$cancelled$finite$iterationLimit(a,b,c){var t=this.a
return new A.bS(t.a,this.b,a,b,c,t.d,t.c,t.b)},
$0(){return this.$3$cancelled$finite$iterationLimit(!1,!0,!1)},
$1$cancelled(a){return this.$3$cancelled$finite$iterationLimit(a,!0,!1)},
$1$iterationLimit(a){return this.$3$cancelled$finite$iterationLimit(!1,!0,a)},
$1$finite(a){return this.$3$cancelled$finite$iterationLimit(!1,a,!1)},
$S:13}
A.dX.prototype={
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
A.aF.prototype={
gb_(a){return isFinite(this.a)&&isFinite(this.b)&&isFinite(this.c)},
gm(a){return A.M(A.d([this.a,this.b,this.c],u.n))},
aw(){var t,s,r,q,p=this,o=p.a,n=p.b,m=p.c,l=Math.max(Math.abs(o),Math.max(Math.abs(n),Math.abs(m)))
if(!p.gb_(0)||l===0)throw A.b(A.p("A direction must be finite and nonzero."))
t=o/l
s=n/l
r=m/l
q=Math.sqrt(t*t+s*s+r*r)
return new A.aF(t/q,s/q,r/q)},
i(a){return"Vec3("+A.k(this.a)+", "+A.k(this.b)+", "+A.k(this.c)+")"}}
A.bk.prototype={}
A.da.prototype={}
A.bh.prototype={}
A.bj.prototype={}
A.cU.prototype={
ca(a,b,c){if(!b.gb_(0))throw A.b(A.p("A point must be finite."))
this.aO(A.em(c,a,null,null,A.d([b.a,b.b,b.c],u.n)))
return new A.bk(a)},
aW(a,b,c,d){var t=u.n,s=A.d([b],t),r=A.d([c],t)
this.aO(A.em(!0,a,r,d==null?null:A.d([d],t),s))
return new A.da(a)},
bS(a,b,c){return this.aW(a,b,c,null)},
bT(a,b,c,d){return this.W(a,A.d([b.a,c.a,d.a],u.s),1,new A.cX(),1e-7)},
bW(a,b,c){return this.W(a,A.d([b.a.a,b.b.a,c.a.a,c.b.a],u.s),1,new A.cY(),1e-7)},
az(a,b,c){return this.W(a,A.d([b.a,c.a.a],u.s),1,new A.d0(c),1e-7)},
c7(a,b,c){return this.W(a,A.d([b.a.a,b.b.a,c.a.a,c.b.a],u.s),3,new A.cZ(),1e-9/Math.sqrt(3))},
c8(a,b,c){return this.W(a,A.d([b.a.a,b.b.a,c.a.a,c.b.a],u.s),1,new A.d_(),1e-9)},
bO(a,b,c,d){var t=A.d([b.a.a,b.b.a,c.a.a,c.b.a,d.a],u.s)
this.W(a,t,1,new A.cW(null),1e-9)},
a2(a){var t,s,r,q,p,o=this.d,n=a.a
if(o.G(n))throw A.b(A.p("Duplicate geometric constraint "+n+"."))
for(t=a.b,s=t.length,r=this.c,q=0;q<s;++q){p=t[q]
if(!r.G(p))throw A.b(A.p("Unknown parameter "+p+"."))}o.n(0,n,a)},
aO(a){var t=this.c,s=a.a
if(t.G(s))throw A.b(A.p("Duplicate geometric parameter "+s+"."))
t.n(0,s,a)},
W(a,b,c,d,e){var t,s,r,q
u.a.a(b)
u.ab.a(d)
t=A.aY(b,A.x(b).c)
s=A.bv(t,A.r(t).c)
t=A.d([],u.t)
for(r=b.length,q=0;q<b.length;b.length===r||(0,A.j)(b),++q)t.push(B.a.aY(s,b[q]))
this.a2(A.hi(new A.cV(d,t),a,s,c,e))}}
A.cX.prototype={
$1(a){var t,s
u.V.a(a)
if(2>=a.length)return A.a(a,2)
t=a[2]
if(0>=t.length)return A.a(t,0)
if(t[0].a<0)throw A.b(A.ae("Distance is negative."))
t=A.cT(A.ai(a[0],a[1]))
if(2>=a.length)return A.a(a,2)
s=a[2]
if(0>=s.length)return A.a(s,0)
return A.d([t.u(0,s[0])],u.W)},
$S:0}
A.cY.prototype={
$1(a){var t
u.V.a(a)
if(1>=a.length)return A.a(a,1)
t=A.cT(A.ai(a[1],a[0]))
if(3>=a.length)return A.a(a,3)
return A.d([t.u(0,A.cT(A.ai(a[3],a[2])))],u.W)},
$S:0}
A.d0.prototype={
$1(a){var t,s
u.V.a(a)
t=a.length
if(0>=t)return A.a(a,0)
s=a[0]
if(1>=t)return A.a(a,1)
return A.d([A.i_(A.ai(s,a[1]),this.a.b)],u.W)},
$S:0}
A.cZ.prototype={
$1(a){var t
u.V.a(a)
if(1>=a.length)return A.a(a,1)
t=A.bf(A.ai(a[1],a[0]))
if(3>=a.length)return A.a(a,3)
return A.fv(t,A.bf(A.ai(a[3],a[2])))},
$S:0}
A.d_.prototype={
$1(a){var t
u.V.a(a)
if(1>=a.length)return A.a(a,1)
t=A.bf(A.ai(a[1],a[0]))
if(3>=a.length)return A.a(a,3)
return A.d([A.fw(t,A.bf(A.ai(a[3],a[2])))],u.W)},
$S:0}
A.cW.prototype={
$1(a){var t,s,r,q,p,o
u.V.a(a)
if(1>=a.length)return A.a(a,1)
t=A.bf(A.ai(a[1],a[0]))
if(3>=a.length)return A.a(a,3)
s=A.bf(A.ai(a[3],a[2]))
r=A.cT(A.fv(t,s))
q=r.bP(A.fw(t,s))
if(4>=a.length)return A.a(a,4)
p=a[4]
if(0>=p.length)return A.a(p,0)
o=q.u(0,p[0])
if(o.a>3.141592653589793)o=o.u(0,6.283185307179586)
p=A.d([o.a<-3.141592653589793?o.q(0,6.283185307179586):o],u.W)
return p},
$S:0}
A.cV.prototype={
$1(a){var t,s,r,q,p
u.V.a(a)
t=A.d([],u.h)
for(s=this.b,r=s.length,q=0;q<s.length;s.length===r||(0,A.j)(s),++q){p=s[q]
if(!(p>=0&&p<a.length))return A.a(a,p)
t.push(a[p])}return this.a.$1(t)},
$S:0}
A.cf.prototype={
a5(a){return a.length===this.a&&B.b.bY(a,new A.d1())}}
A.d1.prototype={
$1(a){return isFinite(a)},
$S:1}
A.cc.prototype={
b3(a,b,c){var t,s,r,q,p,o,n
for(t=this.a,s=a.length,r=b.length,q=c.$flags|0,p=0;p<t;++p){if(!(p<s))return A.a(a,p)
o=a[p]
if(!(p<r))return A.a(b,p)
n=b[p]
q&2&&A.n(c)
if(!(p<c.length))return A.a(c,p)
c[p]=o+n}},
c9(a,b){var t,s,r,q,p=b.length
B.b.U(b,0,p,0)
for(t=this.a,s=b.$flags|0,r=0;r<t;++r){q=r*t+r
s&2&&A.n(b)
if(!(q<p))return A.a(b,q)
b[q]=1}}}
A.cg.prototype={
bh(a,b,c,d,e,f,g){var t,s,r,q,p,o,n,m=this,l=m.a,k=!0
if(l.length!==0){t=g.length
if(t!==0){s=m.r.a
if(s===t)if(s>0)if(m.d.length===t)if(m.e.length===t){k=m.f
k=k.length!==s||B.a.P(k,new A.d3())}}}if(k)throw A.b(A.p("Invalid parameter block "+l+"."))
for(k=g.length,t=m.d,s=t.length,r=m.e,q=r.length,p=0;p<k;++p){if(!(p<s))return A.a(t,p)
o=t[p]
if(!isNaN(o)){if(!(p<q))return A.a(r,p)
n=r[p]
o=isNaN(n)||o>n}else o=!0
if(o)throw A.b(A.p("Invalid bounds for "+l+"."))}m.bN(g)},
bN(a){var t,s,r,q,p,o,n,m=this
u.o.a(a)
if(a.length!==m.b.length||!m.r.a5(new Float64Array(A.G(a))))throw A.b(A.p("Invalid coordinates for "+m.a+"."))
for(t=a.length,s=m.d,r=s.length,q=m.e,p=q.length,o=0;o<t;++o){n=a[o]
if(!(o<r))return A.a(s,o)
if(!(n<s[o])){if(!(o<p))return A.a(q,o)
n=n>q[o]}else n=!0
if(n)throw A.b(A.p("Coordinates for "+m.a+" lie outside their bounds."))}}}
A.d3.prototype={
$1(a){A.ay(a)
return!isFinite(a)||a<=0},
$S:1}
A.bl.prototype={
bj(a,b,c,d,e,f,g,h){var t,s,r=this,q=r.a,p=!0
if(q.length!==0){t=r.c
if(t>0){s=r.b
if(A.aY(s,A.x(s).c).a===c.length){s=r.e
if(s.length===t){p=r.f
p=p.length!==t||B.a.P(s,new A.d8())||B.a.P(p,new A.d9())}}}}if(p)throw A.b(A.p("Invalid residual block "+q+"."))},
bX(a,b,c){return this.d.$3(a,b,c)}}
A.d8.prototype={
$1(a){A.ay(a)
return!isFinite(a)||a<=0},
$S:1}
A.d9.prototype={
$1(a){A.ay(a)
return!isFinite(a)||a<=0},
$S:1}
A.b1.prototype={}
A.dz.prototype={
$3(a,b,c){A.fy(this.a,this.b,this.c,u.E.a(a),b,u.x.a(c),null,null)},
$S:15}
A.dW.prototype={
$2(a,b){return A.m(a)+u.q.a(b).length},
$S:16}
A.d2.prototype={}
A.cK.prototype={
bg(b2){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1=this
for(t=b1.a,s=t.length,r=b1.c,q=0;q<s;++q){if(r.G(t[q].a))throw A.b(A.p("Duplicate parameter "+t[q].a+"."))
r.n(0,t[q].a,q)}p=u.S
o=J.cm(s,p)
for(q=0;q<s;++q)o[q]=q
n=new A.cR(o)
m=A.d([],u.G)
for(l=b1.b,k=l.length,j=u.aU,i=u.bS,h=i.h("f.E"),g=b1.d,f=u.t,e=0;e<k;++e){d=l[e]
c=d.a
if(g.G(c))throw A.b(A.p("Duplicate constraint "+c+"."))
g.n(0,c,e)
b=A.d([],f)
for(c=d.b,a=c.length,a0=0;a0<a;++a0){a1=c[a0]
a2=r.j(0,a1)
if(a2==null)throw A.b(A.p("Unknown parameter "+a1+"."))
B.a.k(b,a2)}B.a.k(m,b)
a3=A.bv(new A.ag(b,j.a(new A.cL(b1)),i),h)
for(q=1;q<a3.length;++q){c=n.$1(a3[q])
if(0>=a3.length)return A.a(a3,0)
B.a.n(o,c,n.$1(a3[0]))}}r=u.aH
a4=A.F(p,r)
for(q=0;q<s;++q)if(!t[q].c)J.an(a4.a6(n.$1(q),new A.cM()),q)
a5=A.F(p,r)
for(e=0;e<k;++e){if(!(e<m.length))return A.a(m,e)
t=m[e]
s=A.x(t)
a3=new A.ag(t,s.h("t(1)").a(new A.cN(b1)),s.h("ag<1>"))
if(!a3.gv(0).p())a6=-1
else{a7=a3.gv(0)
if(!a7.p())A.a1(A.dd())
a6=n.$1(a7.gt())}J.an(a5.a6(a6,new A.cO()),e)}t=A.f4(p)
t.N(0,new A.P(a4,a4.$ti.h("P<1>")))
t.N(0,new A.P(a5,a5.$ti.h("P<1>")))
for(t=A.fe(t,t.r,A.r(t).c),s=b1.e,r=b1.f,l=u.d,k=b1.r,j=t.$ti.c;t.p();){i=t.d
if(i==null)i=j.a(i)
h=k.length
g=a4.j(0,i)
if(g==null)g=B.y
i=a5.j(0,i)
if(i==null)i=B.y
f=A.d([],l)
a8=new A.aG(h,g,A.F(p,p),f)
a8.bm(h,b1,g,i,m)
B.a.k(k,a8)
for(i=g.length,a0=0;a0<g.length;g.length===i||(0,A.j)(g),++a0)s.a6(g[a0],new A.cP()).k(0,h)
for(i=f.length,a0=0;a0<f.length;f.length===i||(0,A.j)(f),++a0){a9=f[a0]
r.n(0,a9.a,h)
for(g=a9.b,c=g.length,b0=0;b0<g.length;g.length===c||(0,A.j)(g),++b0)s.a6(g[b0],new A.cQ()).k(0,h)}}},
gc3(){return B.a.a4(this.r,0,new A.cS(),u.S)}}
A.cR.prototype={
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
A.cL.prototype={
$1(a){var t
A.m(a)
t=this.a.a
if(!(a>=0&&a<t.length))return A.a(t,a)
return!t[a].c},
$S:5}
A.cM.prototype={
$0(){return A.d([],u.t)},
$S:6}
A.cN.prototype={
$1(a){var t
A.m(a)
t=this.a.a
if(!(a>=0&&a<t.length))return A.a(t,a)
return!t[a].c},
$S:5}
A.cO.prototype={
$0(){return A.d([],u.t)},
$S:6}
A.cP.prototype={
$0(){return A.dk(u.S)},
$S:7}
A.cQ.prototype={
$0(){return A.dk(u.S)},
$S:7}
A.cS.prototype={
$2(a,b){var t
A.m(a)
t=u.J.a(b).w
t===$&&A.b8()
return a+t.length},
$S:18}
A.ap.prototype={
ae(){return"GeometrySolveStatus."+this.b}}
A.ci.prototype={}
A.bi.prototype={
bi(a,b,c,d){var t,s=!0
if(this.a.length!==0)if(c.length!==0)if(!B.a.P(c,new A.d4())){t=this.c
if(isFinite(t))if(t>0){s=this.d
s=s.length!==c.length||B.a.P(s,new A.d5())}}if(s)throw A.b(A.p("Invalid geometric preference target."))}}
A.d4.prototype={
$1(a){return!isFinite(A.ay(a))},
$S:1}
A.d5.prototype={
$1(a){A.ay(a)
return!isFinite(a)||a<=0},
$S:1}
A.ch.prototype={}
A.a2.prototype={
ae(){return"GeometryPreferenceStatus."+this.b}}
A.d6.prototype={}
A.aB.prototype={}
A.db.prototype={
gc5(){var t,s,r,q,p,o,n
for(t=this.e,s=t.length,r=0,q=0;q<s;++q){p=t[q]
o=p.f
n=o==null?null:p.d-o
if(n==null)return null
r+=n}return this.a===B.n?r:null}}
A.dc.prototype={
bk(a,b){var t,s,r,q,p,o,n,m,l,k,j=this,i=A.d([],u.w)
for(t=j.a,s=t.a,r=s.length,q=0;q<r;++q)i.push(new Float64Array(A.G(s[q].b)))
j.b=u.E.a(i)
i=t.r
p=i.length
o=J.cm(p,u.S)
for(n=0;n<p;++n)o[n]=n
j.e.N(0,o)
s=A.d([],u.d7)
for(r=i.length,q=0;q<i.length;i.length===r||(0,A.j)(i),++q){m=i[q]
l=m.f
k=new Float64Array(l)
s.push(new A.bZ(m,t,k,new Float64Array(l)))}u.ba.a(s)
j.d!==$&&A.eJ()
j.d=s},
b9(a){var t,s,r,q=this.bp(B.T,B.B,null,null,null,u.r.a(a),B.L)
try{for(t=q.aE(),s=t.$ti,t=new A.aN(t.a(),s.h("aN<1>")),s=s.c;t.p();){r=t.b
if(r==null)s.a(r)}t=q.at
t.toString
return t}finally{this.x=!1}},
bp(a9,b0,b1,b2,b3,b4,b5){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8=this
u.r.a(b4)
if(a8.x)throw A.b(A.ae("This session already has an active solve."))
t=a9.c
s=a9.d
r=a9.e
q=a9.f
p=a9.r
o=a9.w
n=a9.x
if(!isFinite(t)||t<=0||!isFinite(s)||s<=0||!isFinite(r)||r<0||!isFinite(q)||q<0||!isFinite(p)||p<=0)A.a1(A.p("Invalid geometric solve options."))
m=b5.b
l=b5.e
k=b5.f
j=b5.r
i=b5.w
if(m<1||!isFinite(l)||l<=0||!isFinite(k)||k<=0||!isFinite(j)||j<=0||isNaN(i)||i<=0)A.a1(A.p("Invalid geometric preference options."))
h=A.d([],u.br)
for(g=b4.length,f=a8.a,e=f.c,d=f.a,c=d.length,b=0;b<b4.length;b4.length===g||(0,A.j)(b4),++b){a=b4[b]
a0=A.eZ(a.d,a.a,a.b,a.c)
a1=a0.a
a2=e.j(0,a1)
if(a2!=null){if(a2>>>0!==a2||a2>=c)return A.a(d,a2)
a3=!d[a2].r.a5(new Float64Array(A.G(a0.b)))}else a3=!0
if(a3)throw A.b(A.p("Invalid preference for "+a1+"."))
B.a.k(h,new A.av(a2,a0,new Float64Array(A.G(a0.b))))}for(g=h.length,e=a8.e,a1=f.e,b=0;b<h.length;h.length===g||(0,A.j)(h),++b){a3=h[b].a
if(!(a3<c))return A.a(d,a3)
if(!d[a3].c){a3=a1.j(0,a3)
e.N(0,a3==null?B.a2:a3)}}a4=a8.r
if(a4!=null)g=!(a4.r===p&&a4.w===o&&a4.x===n)
else g=!1
if(g){a5=f.r.length
a6=J.cm(a5,u.S)
for(a7=0;a7<a5;++a7)a6[a7]=a7
e.N(0,a6)}a8.x=!0
g=a8.w
f=A.d([],u.c)
d=u.S
c=a8.b
c===$&&A.b8()
c=A.dV(c)
e=A.aY(e,d)
a1=new A.dv()
$.eM()
a3=$.dr.$0()
a1.a=a3
a1.b=null
return new A.cG(a8,new A.ci(a9.a,a9.b,t,s,r,q,p,o,n),b0,b1,b2,g,h,new A.ch(b5.a,m,b5.c,b5.d,l,k,j,i),c,e,a1,f,A.dk(d))},
sbr(a){this.c=u.x.a(a)}}
A.aM.prototype={}
A.aG.prototype={
bm(a5,a6,a7,a8,a9){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4=this
for(t=a4.b,s=t.length,r=a4.c,q=a6.a,p=q.length,o=0;o<t.length;t.length===s||(0,A.j)(t),++o){n=t[o]
r.n(0,n,a4.e)
m=a4.e
if(!(n>=0&&n<p))return A.a(q,n)
a4.e=m+q[n].r.a}t=u.t
l=A.d([0],t)
k=A.d([],t)
for(s=a8.length,m=a6.b,j=m.length,i=a4.d,o=0;o<a8.length;a8.length===s||(0,A.j)(a8),++o){h=a8[o]
if(!(h>=0&&h<a9.length))return A.a(a9,h)
g=a9[h]
f=A.d([],t)
e=A.d([],t)
d=A.d([],t)
for(c=g.length,b=0,a=0;a<g.length;g.length===c||(0,A.j)(g),++a){n=g[a]
a0=r.j(0,n)
a1=a0==null
B.a.k(e,a1?-1:f.length)
B.a.k(d,a1?-1:b)
if(!a1){if(!(n<p))return A.a(q,n)
b+=q[n].r.a
for(a2=0;a2<q[n].r.a;++a2)B.a.k(f,a0+a2)}}B.a.k(i,new A.aM(h,g,a4.f,e,d,b))
if(!(h<j))return A.a(m,h)
a3=0
for(;a3<m[h].c;++a3){B.a.N(k,f)
B.a.k(l,k.length);++a4.f}}t=new Int32Array(A.G(l))
a4.r!==$&&A.eJ()
a4.r=t
t=new Int32Array(A.G(k))
a4.w!==$&&A.eJ()
a4.w=t}}
A.bZ.prototype={
gD(){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a=this,a0=a.e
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
f===$&&A.b8()
e=t.w
e===$&&A.b8()
d=new Float64Array(e.length)
c=new A.du(n,k,f,e,d)
c.bl(e,k,f,n,d)
b=new A.dT(c,m,l,j,i,h,g,A.F(s,r),A.F(s,r),A.F(s,r),p,q,o)
b.bn(t,a.b)
a.e!==$&&A.iZ()
a.e=b
a0=b}return a0}}
A.dT.prototype={
bn(a3,a4){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2=this
for(t=a3.b,s=t.length,r=a2.y,q=a2.x,p=a4.a,o=p.length,n=a2.w,m=0;m<t.length;t.length===s||(0,A.j)(t),++m){l=t[m]
if(!(l>=0&&l<o))return A.a(p,l)
k=p[l].r.a
n.n(0,l,new Float64Array(k*k))
q.n(0,l,new Float64Array(k))
r.n(0,l,new Float64Array(k))}for(t=a3.d,s=t.length,r=a2.as,q=a4.b,n=q.length,k=a2.Q,j=u.w,i=a2.z,m=0;m<t.length;t.length===s||(0,A.j)(t),++m){h=t[m]
g=h.a
if(!(g>=0&&g<n))return A.a(q,g)
f=q[g]
e=A.d([],j)
for(d=h.b,c=d.length,b=0;b<d.length;d.length===c||(0,A.j)(d),++b){l=d[b]
if(!(l<o))return A.a(p,l)
a=p[l]
e.push(new Float64Array(a.r.a))}B.a.k(i,e)
e=A.d([],j)
for(c=d.length,a=f.c,a0=f instanceof A.b1,b=0;b<d.length;d.length===c||(0,A.j)(d),++b){l=d[b]
if(a0){if(!(l<o))return A.a(p,l)
a1=p[l].c}else a1=!1
if(a1)a1=0
else{if(!(l<o))return A.a(p,l)
a1=p[l].r.a*a}e.push(new Float64Array(a1))}B.a.k(k,e)
g=q[g]
B.a.k(r,new Float64Array(g.c))}}}
A.dH.prototype={}
A.av.prototype={}
A.dG.prototype={}
A.cG.prototype={
B(){var t,s=this
if(s.a.w!==s.f)return s.ch=B.x
t=s.ch
if(t!=null)return t
return null},
bK(){return this.B()!=null},
aE(){return new A.aw(this.bc(),u.p)},
bc(){var t=this
return function(){var s=0,r=2,q=[],p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a
return function $async$aE(a0,a1,a2){if(a1===1){q.push(a2)
s=r}for(;;)switch(s){case 0:a=t.B()
if(a!=null){t.S(a)
s=1
break}p=t.a,o=p.a.r,n=o.length,m=t.Q,l=t.b.a,k=t.y,j=p.f,i=t.as,h=t.x,g=0
case 3:if(!(g<o.length)){s=5
break}f=o[g]
e=p.d
e===$&&A.b8()
d=f.a
if(!(d<e.length)){A.a(e,d)
s=1
break}c=e[d]
a=t.B()
if(a!=null){t.S(a)
s=1
break}if(!k.aq(0,d)&&j.G(d)){e=j.j(0,d)
e.toString
B.a.k(m,e)
i.k(0,d);++t.k2
s=4
break}++t.k1
s=6
return a0.ao(t.al(c,l))
case 6:if(c.r)i.k(0,d)
if(t.ay!=null){B.a.k(m,t.ad(c,!1))
p=t.ay
p.toString
t.F(p,t.CW)
s=1
break}b=f.e===0||t.a0(c,h,!0)
a=t.B()
if(a!=null){t.S(a)
s=1
break}if(!(t.T(c,!1)<=1)){t.F(B.c,"Residual callback changed during evaluation.")
s=1
break}B.a.k(m,t.ad(c,b))
s=7
return a0.b=0,1
case 7:case 4:o.length===n||(0,A.j)(o),++g
s=3
break
case 5:s=t.r.length!==0?8:9
break
case 8:s=10
return a0.ao(t.aN())
case 10:if(t.at!=null){s=1
break}case 9:a=t.B()
t.S(a==null?B.n:a)
case 1:return 0
case 2:return a0.c=q.at(-1),3}}}},
aN(){return new A.aw(this.bz(),u.p)},
bz(){var t=this
return function(){var s=0,r=2,q=[],p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6,b7,b8,b9,c0,c1,c2,c3,c4,c5,c6,c7,c8,c9,d0,d1,d2,d3,d4,d5,d6,d7,d8,d9,e0,e1,e2,e3,e4,e5,e6,e7,e8,e9,f0,f1,f2,f3,f4,f5,f6,f7,f8,f9,g0
return function $async$aN(g1,g2,g3){if(g2===1){q.push(g3)
s=r}for(;;)A:switch(s){case 0:for(p=t.r,o=p.length,n=t.a,m=n.a,l=m.a,k=l.length,j=t.x,i=0;i<p.length;p.length===o||(0,A.j)(p),++i){h=p[i]
g=h.a
if(!(g<k)){A.a(l,g)
s=1
break A}f=l[g]
if(!(g<j.length)){A.a(j,g)
s=1
break A}A.il(f.r,j[g],h.c)}o=B.a.gaX(t.ak())
t.cy=o
if(!isFinite(o)){t.F(B.c,"Preference objective is non-finite.")
s=1
break}o=m.r,m=o.length,g=t.Q,f=t.w,e=f.b,d=t.b,c=d.f,b=f.c,a=f.f,a0=f.w,a1=f.a,a2=f.e,a3=d.w,d=d.x,a4=f.d,f=f.r,a5=t.gam(),a6=u.S,a7=u.q,a8=A.x(p),a9=a8.h("t(1)"),a8=a8.h("ag<1>"),b0=a8.h("f.E"),i=0
case 3:if(!(i<o.length)){s=5
break}b1=o[i]
b2=A.bv(new A.ag(p,a9.a(new A.dL(b1)),a8),b0)
if(b2.length===0){s=4
break}b3=n.d
b3===$&&A.b8()
b4=b1.a
if(!(b4<b3.length)){A.a(b3,b4)
s=1
break}b5=b3[b4]
b4=A.F(a6,a7)
for(b3=b1.b,b6=b3.length,b7=0;b7<b3.length;b3.length===b6||(0,A.j)(b3),++b7){b8=b3[b7]
if(!(b8>=0&&b8<k)){A.a(l,b8)
s=1
break A}b9=l[b8]
b4.n(0,b8,new Float64Array(b9.r.a))}b6=b1.f
c0=new Float64Array(b6)
c1=new Float64Array(b6)
b6=b1.c,b9=b5.c,c2=b5.d,c3=!1,c4=0
case 6:if(!!c3){s=8
break}c5=t.B()
if(c5!=null){t.S(c5)
s=1
break}if(!t.a0(b5,j,!0)){p=t.B()
if(p==null)p=B.c
t.F(p,t.ax)
s=1
break}c6=t.bB(b5,b2)
c7=c6.a
if(!isFinite(c7)||!isFinite(c6.c)||B.b.P(c6.d,new A.dM())){t.F(B.c,"Preference objective or derivative is non-finite.")
s=1
break}if(c6.b<=a){s=8
break}c8=b5.gD()
c9=c6.d
d0=A.iV(c8.a,c9,a3,d,a4,f,a5)
c5=t.B()
if(c5!=null){t.S(c5)
s=1
break}d1=d0.a
if(d1!==B.d){t.F(d1===B.j?B.q:B.c,"The preference nullspace projection did not converge.")
s=1
break}d1=d0.b
d2=A.M(d1)
if(d2<=a2*Math.max(1,A.M(c9))){s=8
break}if(c4>=a1){t.F(B.q,"Preference iteration budget reached; hard constraints remain feasible, but this transaction was not committed.")
s=1
break}++t.db
for(c9=b3.length,b7=0;b7<b3.length;b3.length===c9||(0,A.j)(b3),++b7){b8=b3[b7]
d3=b4.j(0,b8)
d3.toString
if(!(b8>=0&&b8<j.length)){A.a(j,b8)
s=1
break A}B.b.I(d3,0,j[b8])}B.b.I(c0,0,b9)
B.b.I(c1,0,c2)
d4=new A.dO(t,b1,b4,b5,c0,c1)
d5=t.bA(b5,b2,d1)
if(!isFinite(d5)||d5<=0){t.F(B.c,"Preference directional curvature is undefined.")
s=1
break}d6=d2*d2/d5
if(d2*d6>a0)d6=a0/d2
c9=d1.length,d7=!1,d8=null,d9=0
case 9:if(!(e0=!1,d9<e)){s=11
break}d4.$0()
for(d3=b3.length,e1=-d6,e2=!0,e3=0,b7=0;b7<b3.length;b3.length===d3||(0,A.j)(b3),++b7){b8=b3[b7]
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
break A}e5.b3(e7,e6,j[b8])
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
break A}f6=B.m.ap(f5,f6,f2[f1])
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
break A}e2=B.r.a8(e2,e5.a5(j[b8]))}if(e2&&Math.sqrt(e3)<=c){d4.$0()
c3=!0
s=11
break}s=e2?12:14
break
case 12:++t.dy
s=15
return g1.ao(t.al(b5,b))
case 15:c5=t.B()
if(c5!=null){d4.$0()
t.S(c5)
s=1
break}if(t.ay==null&&t.T(b5,!1)<=1){f8=t.aQ(b5,b2,!1)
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
t.F(p,"No feasible improving preference step was found; the transaction was not committed.")
s=1
break}s=17
return g1.b=0,1
case 17:case 7:++c4
s=6
break
case 8:if(!t.a0(b5,j,!0)||!(t.T(b5,!1)<=1)){p=t.B()
if(p==null)p=B.c
o=t.ax
t.F(p,o==null?"Required constraints failed final preference validation.":o)
s=1
break}f9=t.ad(b5,!0)
g0=B.a.c_(g,new A.dN(b1))
if(g0>=0)B.a.n(g,g0,f9)
else B.a.k(g,f9)
case 4:o.length===m||(0,A.j)(o),++i
s=3
break
case 5:t.cx=t.aL(t.ak()[1]<=a?B.M:B.w)
case 1:return 0
case 2:return g1.c=q.at(-1),3}}}},
aQ(b3,b4,b5){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2
u.Q.a(b4)
t=b3.a
s=t.e
r=new Float64Array(s)
q=A.F(u.S,u.i)
for(p=b4.length,o=this.x,n=this.a.a.a,m=n.length,t=t.c,l=0,k=0,j=0;j<b4.length;b4.length===p||(0,A.j)(b4),++j){i=b4[j]
h=i.a
g=i.b
if(!(h<m))return A.a(n,h)
f=n[h]
e=f.r.a
d=t.j(0,h)
d.toString
b3.gD().w.j(0,h).toString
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
q.n(0,h,d+a6)}return new A.dG(l,k,q.a===0?1:new A.Y(q,q.$ti.h("Y<2>")).cb(0,B.A),r)},
bB(a,b){return this.aQ(a,b,!0)},
ak(){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b
for(t=this.r,s=t.length,r=this.x,q=0,p=0,o=0;o<t.length;t.length===s||(0,A.j)(t),++o){n=t[o]
for(m=n.c,l=m.length,k=n.a,j=r.length,i=n.b,h=i.d,g=h.length,f=0,e=0;e<l;++e){if(!(k<j))return A.a(r,k)
d=r[k]
if(!(e<d.length))return A.a(d,e)
d=d[e]
c=m[e]
if(!(e<g))return A.a(h,e)
b=(d-c)/h[e]
f+=b*b}q+=0.5*i.c*f
p=Math.max(p,Math.sqrt(f))}return A.d([q,p],u.n)},
bA(a5,a6,a7){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4
u.Q.a(a6)
for(t=a6.length,s=a7.length,r=this.a.a.a,q=r.length,p=a5.a.c,o=0,n=0;n<a6.length;a6.length===t||(0,A.j)(a6),++n){m=a6[n]
l=m.a
if(!(l<q))return A.a(r,l)
k=r[l]
j=p.j(0,l)
j.toString
i=a5.gD().w.j(0,l)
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
aL(a){this.ak()
this.cy.toString
return new A.d6()},
al(a,b){return new A.aw(this.bI(a,b),u.p)},
bI(a,b){var t=this
return function(){var s=a,r=b
var q=0,p=2,o=[],n,m,l,k,j,i,h,g,f,e,d,c,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6,b7,b8,b9,c0,c1,c2,c3,c4,c5,c6,c7,c8,c9,d0,d1,d2,d3,d4,d5,d6,d7,d8,d9,e0,e1
return function $async$al(e2,e3,e4){if(e3===1){o.push(e4)
q=p}for(;;)A:switch(q){case 0:t.CW=t.ay=null
n=s.a
m=t.x
if(!t.a0(s,m,!1)){m=t.B()
t.ay=m==null?B.c:m
t.CW=t.ax
q=1
break}q=3
return e2.b=0,1
case 3:l=t.b
k=l.c
j=A.bw(m,!0,u.q)
for(i=n.b,h=i.length,g=0;g<i.length;i.length===h||(0,A.j)(i),++g){f=i[g]
e=s.gD().y.j(0,f)
e.toString
B.a.n(j,f,e)}h=l.f
e=t.a.a.a
d=e.length
c=n.c
a0=s.d
a1=l.b
a2=l.d
a3=t.gam()
a4=u.F
l=l.e
a5=s.c
a6=2
a7=B.q
a8=0
case 4:if(!(a8<r&&!(t.T(s,!1)<=1))){q=5
break}a9=t.B()
if(a9!=null){t.ay=a9
q=1
break}if(n.e===0){a7=B.l
q=5
break}if(!t.a0(s,m,!0)){m=t.B()
t.ay=m==null?B.c:m
t.CW=t.ax
q=1
break}++t.id
b0=s.gD()
b1=b0.a
b2=b0.e
b1.R(a0,b2)
b3=b0.d
b1.b2(b3)
for(b4=0,b5=1e-12,b6=0;b7=n.e,b6<b7;++b6){if(!(b6<b2.length)){A.a(b2,b6)
q=1
break A}b4=Math.max(b4,Math.abs(b2[b6]))
if(!(b6<b3.length)){A.a(b3,b6)
q=1
break A}b5=Math.max(b5,b3[b6])}B.b.U(b3,0,b7,b5)
b8=0.5*A.a4(a0,a0)
if(!isFinite(b8)||!isFinite(b4)||B.b.P(b3,new A.dP())){a7=B.c
q=5
break}if(b4<=l){a7=B.l
q=5
break}++t.fy
a4.a(a3)
b7=b1.b
b9=(b7<=64&&(b1.a+b7)*b7<=262144?B.C:B.K).aD(b1,a0,k,b3,a1,a2,a3)
t.go=t.go+b9.c
a9=t.B()
if(a9!=null){t.ay=a9
q=1
break}b3=b9.a
q=b3!==B.d?7:8
break
case 7:if(b3===B.k){t.ay=B.U
q=1
break}k*=a6
a6*=2
a7=b3===B.j?B.q:B.c
if(!isFinite(k)||k>1e30){q=5
break}q=9
return e2.b=0,1
case 9:q=6
break
case 8:b3=b0.f
b7=b9.b
B.b.I(b3,0,b7)
for(c0=i.length,c1=b7.length,c2=!0,g=0;g<i.length;i.length===c0||(0,A.j)(i),++g){f=i[g]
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
break A}c6.b3(c9,c5,j[f])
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
break A}d6=B.m.ap(d5,d6,d2[d0])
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
break A}c2=B.r.a8(c2,c6.a5(j[f]))}if(A.M(b3)<=h){a7=B.l
q=5
break}d8=!1
if(c2&&t.aI(s,j,!1,!0)){b7=b0.c
d9=0.5*A.a4(b7,b7)
c0=b0.r
b1.V(b3,c0)
e0=-A.a4(b2,b3)-0.5*A.a4(c0,c0)
e1=e0>0?(b8-d9)/e0:-1
if(isFinite(d9))if(!(t.T(s,!0)<=1)){b1=d9<b8&&e1>0.0001
d8=b1}else d8=!0
if(d8){for(b1=i.length,g=0;g<i.length;i.length===b1||(0,A.j)(i),++g){f=i[g]
if(!(f>=0&&f<m.length)){A.a(m,f)
q=1
break A}b2=m[f]
if(!(f<j.length)){A.a(j,f)
q=1
break A}B.b.I(b2,0,j[f])}B.b.I(a5,0,b0.b)
B.b.I(a0,0,b7)
k=B.m.ap(k*Math.max(0.3333333333333333,1-Math.pow(2*e1-1,3)),1e-15,1e30)
a6=2}}a9=t.B()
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
case 5:if(!(t.T(s,!1)<=1)){t.ay=a7
t.CW="Required equations remain outside tolerance; local nonconvergence does not prove infeasibility."}case 1:return 0
case 2:return e2.c=o.at(-1),3}}}},
aI(b7,b8,b9,c0){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,b0,b1,b2,b3,b4,b5,b6=this
u.E.a(b8)
t=c0?b7.gD().b:b7.c
s=c0?b7.gD().c:b7.d
b6.ax=null
try{if(b9)for(a3=b7.a.b,a4=a3.length,a5=b6.a.a.a,a6=0;a6<a3.length;a3.length===a4||(0,A.j)(a3),++a6){r=a3[a6]
a7=B.a.j(a5,r)
a8=B.a.j(b8,r)
a9=b7.gD().w.j(0,r)
a9.toString
a7.r.c9(a8,a9)}q=0
a3=b7.a.d
a4=b6.a.a
a5=a4.a
a7=!b9
a4=a4.b
a8=a4.length
for(;;){a9=q
b0=a3.length
if(typeof a9!=="number")return a9.E()
if(!(a9<b0))break
if(b6.B()!=null)return!1
p=B.a.j(a3,q)
a9=p.a
if(!(a9>=0&&a9<a8))return A.a(a4,a9)
o=a4[a9]
a9=b7.gD()
n=B.a.j(a9.z,q)
m=B.a.j(a9.Q,q)
l=0
for(;;){b0=l
b1=J.A(n)
if(typeof b0!=="number")return b0.E()
if(!(b0<b1))break
b0=l
b1=B.a.j(p.b,l)
if(!(b1<b8.length))return A.a(b8,b1)
J.ek(n,b0,b8[b1])
if(b9)B.b.U(J.c(m,l),0,J.c(m,l).length,0)
b0=l
if(typeof b0!=="number")return b0.q()
l=b0+1}k=B.a.j(a9.as,q)
J.h1(k,0,J.A(k),0/0)
if(o instanceof A.b1){b0=o.a
b1=o.c
b2=o.r
b3=b9?m:null
b4=p.e
A.fy(b0,b1,b2,n,k,b3,p.f,b4)
if(b9)b6.k3=b6.k3+p.f}else{b0=b9?m:null
o.bX(n,k,b0)}++b6.fr
if(b9)++b6.fx
j=0
for(;;){b0=j
b1=o.c
if(typeof b0!=="number")return b0.E()
if(!(b0<b1))break
A:{b0=p.c
b1=j
if(typeof b1!=="number")return A.a0(b1)
i=b0+b1
J.ek(t,i,J.c(k,j))
J.ek(s,i,J.c(k,j)/B.a.j(o.f,j))
if(!isFinite(J.c(s,i))){b6.ax="Non-finite residual in "+o.a+"."
return!1}if(a7)break A
h=0
for(;;){b0=h
b1=J.A(n)
if(typeof b0!=="number")return b0.E()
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
if(typeof b0!=="number")return b0.E()
if(typeof b1!=="number")return A.a0(b1)
if(!(b0<b1))break
a=0
a0=0
for(;;){b0=a0
b1=d
if(typeof b0!=="number")return b0.E()
if(typeof b1!=="number")return A.a0(b1)
if(!(b0<b1))break
b0=a
b1=J.c(m,h)
b2=j
b3=d
if(typeof b2!=="number")return b2.l()
if(typeof b3!=="number")return A.a0(b3)
b4=a0
if(typeof b4!=="number")return A.a0(b4)
b4=b2*b3+b4
if(b4>>>0!==b4||b4>=b1.length)return A.a(b1,b4)
b4=b1[b4]
b1=a0
b3=c
if(typeof b1!=="number")return b1.l()
if(typeof b3!=="number")return A.a0(b3)
b2=b
if(typeof b2!=="number")return A.a0(b2)
b2=J.c(e,b1*b3+b2)
if(typeof b0!=="number")return b0.q()
a=b0+b4*b2
b0=a0
if(typeof b0!=="number")return b0.q()
a0=b0+1}b0=a
b1=B.a.j(f.f,b)
if(typeof b0!=="number")return b0.l()
a1=b0*b1/B.a.j(o.f,j)
if(!isFinite(a1)){b6.ax="Non-finite Jacobian in "+o.a+"."
return!1}b0=a9.a
b1=B.a_.j(b0.c,i)
b2=B.a.j(p.d,h)
b3=b
if(typeof b3!=="number")return A.a0(b3)
B.b.n(b0.e,b1+b2+b3,a1)
b0=b
if(typeof b0!=="number")return b0.q()
b=b0+1}}b0=h
if(typeof b0!=="number")return b0.q()
h=b0+1}}b0=j
if(typeof b0!=="number")return b0.q()
j=b0+1}a9=q
if(typeof a9!=="number")return a9.q()
q=a9+1}if(!c0)b7.r=!0
return!0}catch(b5){a2=A.eK(b5)
b6.ax="Residual evaluation failed: "+A.k(a2)
return!1}},
a0(a,b,c){return this.aI(a,b,c,!1)},
T(a,b){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d=b?a.gD().b:a.c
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
by(a){return this.T(a,!1)},
ad(a9,b0){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2=this,a3=a9.a,a4=A.d([],u.s),a5=a3.e,a6=a2.b,a7=a6.w,a8=a5<=a7&&a3.f*a5<=a6.x
if(!a8)a9.f=null
if(a5===0||a3.f===0)t=0
else if(b0&&a8){s=a9.f
if(s!=null){a5=a9.gD()
a5=s.b===a6.r&&s.c===a7&&s.d===a6.x&&A.ip(s.a,a5.a.e)}else a5=!1
if(a5){t=s.e
B.a.N(a4,s.f);++a2.ok}else{a5=a9.gD().a
r=a5.cd();++a2.k4
q=a6.r
p=a2.gam()
o=A.fH(r,a3.f,a3.e,q,p)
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
d=A.fH(l,a3.e,a3.f,q,p)
n=d!=null&&d.a===t
if(n){p=d.b
c=A.aY(p,A.x(p).c)
for(p=a3.d,m=p.length,k=a2.a.a.b,j=k.length,b=0;b<p.length;p.length===m||(0,A.j)(p),++b){a=p[b]
h=a.a
if(!(h>=0&&h<j))return A.a(k,h)
a0=k[h]
for(h=a0.c,f=a.c,a1=!0,i=0;i<h;++i)a1=B.r.a8(a1,!c.aq(0,f+i))
if(a1)B.a.k(a4,a0.a)}}}if(n){t.toString
a9.f=new A.dH(new Float64Array(A.G(a5.e)),q,a7,a6.x,t,A.B(a4,u.N))}}}else t=null
a5=u.N
A.B(J.h6(a3.b,new A.dJ(a2),u.z),a5)
a6=a3.d
a7=A.x(a6)
A.B(new A.ac(a6,a7.h("@(1)").a(new A.dK(a2)),a7.h("ac<1,@>")),a5)
a7=a3.e
A.B(a4,a5)
a2.by(a9)
return new A.aB(a3.a,a7,t)},
F(a7,a8){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e,d,c,b,a,a0,a1,a2,a3,a4=this,a5=a4.a,a6=a4.f
if(a5.w!==a6)a7=B.x
t=a4.z
if(t.b==null)t.b=$.dr.$0()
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
default:s=null}a4.cx=a4.aL(s)}s=u.N
r=u.o
q=A.F(s,r)
for(p=a5.a,o=p.r,n=o.length,m=p.b,l=m.length,k=u.i,j=a4.as,i=0;i<o.length;o.length===n||(0,A.j)(o),++i){h=o[i]
g=h.a
if(!j.aq(0,g))continue
f=a5.d
f===$&&A.b8()
if(!(g<f.length))return A.a(f,g)
e=f[g]
for(g=h.d,f=g.length,d=e.c,c=d.length,b=0;b<g.length;g.length===f||(0,A.j)(g),++b){a=g[b]
a0=a.a
if(!(a0>=0&&a0<l))return A.a(m,a0)
a1=m[a0]
a0=a.c
a2=A.bw(new Float64Array(d.subarray(a0,A.hX(a0,a0+a1.c,c))),!1,k)
a2.$flags=3
q.n(0,a1.a,a2)}}o=a4.x
n=A.ir(p,o)
r=A.eV(q,s,r)
s=a4.Q
m=A.B(s,u.M)
p.gc3()
A.hh(t.gbU())
a4.at=new A.db(a7,n,r,m)
if(a5.w!==a6)return
if(a7===B.n){a5.sbr(A.dV(o))
a5.b=u.E.a(A.dV(o))
a5.e.cc(a4.y)
a5.r=a4.b
for(a6=s.length,a5=a5.f,i=0;i<s.length;s.length===a6||(0,A.j)(s),++i){a3=s[i]
a5.n(0,a3.a,a3)}}else{a6=a5.c
if(a6!=null){a5.b=u.E.a(A.dV(a6))
a5.e.N(0,a4.y)}}},
S(a){return this.F(a,null)}}
A.dL.prototype={
$1(a){return this.a.c.G(u.bd.a(a).a)},
$S:20}
A.dM.prototype={
$1(a){return!isFinite(a)},
$S:1}
A.dO.prototype={
$0(){var t,s,r,q,p,o,n,m,l=this
for(t=l.b.b,s=t.length,r=l.a.x,q=l.c,p=0;p<t.length;t.length===s||(0,A.j)(t),++p){o=t[p]
if(!(o>=0&&o<r.length))return A.a(r,o)
n=r[o]
m=q.j(0,o)
m.toString
B.b.I(n,0,m)}t=l.d
B.b.I(t.c,0,l.e)
B.b.I(t.d,0,l.f)},
$S:21}
A.dN.prototype={
$1(a){return u.M.a(a).a===this.a.a},
$S:22}
A.dP.prototype={
$1(a){return!isFinite(a)},
$S:1}
A.dJ.prototype={
$1(a){var t
A.m(a)
t=this.a.a.a.a
if(!(a>=0&&a<t.length))return A.a(t,a)
return t[a].a},
$S:23}
A.dK.prototype={
$1(a){var t=this.a.a.a.b,s=u.ak.a(a).a
if(!(s>=0&&s<t.length))return A.a(t,s)
return t[s].a},
$S:24}
A.eh.prototype={
$1(a){var t=this.a,s=t.length
if(!(a>=0&&a<s))return A.a(t,a)
return new A.bh(t[a],t[B.f.b8(a+1,s)])},
$S:25}
A.ec.prototype={
$1(a){var t,s,r,q,p,o,n
u.V.a(a)
q=this.a
p=q.length
if(0>=p)return A.a(q,0)
o=q[0]
n=a.length
if(!(o>=0&&o<n))return A.a(a,o)
t=a[o]
if(1>=p)return A.a(q,1)
o=q[1]
if(!(o>=0&&o<n))return A.a(a,o)
s=a[o]
if(2>=p)return A.a(q,2)
q=q[2]
if(!(q>=0&&q<n))return A.a(a,q)
r=a[q]
return A.d([J.c(t,0).u(0,J.c(s,0).q(0,J.c(r,0)).l(0,0.5)),J.c(t,1).u(0,J.c(s,1).q(0,J.c(r,1)).l(0,0.5))],u.W)},
$S:0}
A.ed.prototype={
$1(a){var t,s,r,q,p,o,n,m,l,k,j,i,h,g,f,e
u.V.a(a)
i=this.a
h=i.length
if(0>=h)return A.a(i,0)
g=i[0]
f=a.length
if(!(g>=0&&g<f))return A.a(a,g)
t=a[g]
if(1>=h)return A.a(i,1)
g=i[1]
if(!(g>=0&&g<f))return A.a(a,g)
s=a[g]
if(2>=h)return A.a(i,2)
g=i[2]
if(!(g>=0&&g<f))return A.a(a,g)
r=a[g]
if(3>=h)return A.a(i,3)
i=i[3]
if(!(i>=0&&i<f))return A.a(a,i)
q=a[i]
p=J.c(q,0).u(0,J.c(r,0))
o=J.c(q,1).u(0,J.c(r,1))
i=J.eN(p,p).q(0,J.eN(o,o))
e=Math.sqrt(i.a)
n=i.bM(e,0.5/e)
m=J.c(t,0).q(0,J.c(s,0)).l(0,0.5)
l=J.c(t,1).q(0,J.c(s,1)).l(0,0.5)
k=J.cJ(m,J.c(r,0)).l(0,o).u(0,J.cJ(l,J.c(r,1)).l(0,p)).aA(0,n)
j=J.c(s,0).u(0,J.c(t,0)).l(0,p).q(0,J.c(s,1).u(0,J.c(t,1)).l(0,o)).aA(0,n)
return A.d([k,j],u.W)},
$S:0}
A.ee.prototype={
$1(a){var t,s,r,q,p,o,n,m,l,k,j,i
u.V.a(a)
l=this.a
k=l.length
if(0>=k)return A.a(l,0)
j=l[0]
i=a.length
if(!(j>=0&&j<i))return A.a(a,j)
t=a[j]
if(1>=k)return A.a(l,1)
j=l[1]
if(!(j>=0&&j<i))return A.a(a,j)
s=a[j]
if(2>=k)return A.a(l,2)
j=l[2]
if(!(j>=0&&j<i))return A.a(a,j)
r=a[j]
if(3>=k)return A.a(l,3)
l=l[3]
if(!(l>=0&&l<i))return A.a(a,l)
q=a[l]
l=this.b
p=J.c(t,0).q(0,J.c(s,0)).l(0,0.5).u(0,J.c(s,1).u(0,J.c(t,1)).l(0,l))
o=J.c(t,1).q(0,J.c(s,1)).l(0,0.5).q(0,J.c(s,0).u(0,J.c(t,0)).l(0,l))
l=this.c
n=J.c(r,0).q(0,J.c(q,0)).l(0,0.5).u(0,J.c(q,1).u(0,J.c(r,1)).l(0,l))
m=J.c(r,1).q(0,J.c(q,1)).l(0,0.5).q(0,J.c(q,0).u(0,J.c(r,0)).l(0,l))
return A.d([J.cJ(p,n),J.cJ(o,m)],u.W)},
$S:0}
A.ef.prototype={
$2(a,b){var t,s,r
A.ah(a)
u.o.a(b)
if(!B.i.bb(a,"constraint"))return
t=A.hs(B.i.bd(a,10),null)
if(t==null)return
s=J.h2(b,0,new A.eb(),u.i)
r=s
if(typeof r!=="number")return r.aB()
if(r>0.000001)B.a.k(this.a,new A.ab(t,s,u.v))},
$S:26}
A.eb.prototype={
$2(a,b){return Math.max(A.ay(a),Math.abs(A.ay(b)))},
$S:27}
A.eg.prototype={
$2(a,b){var t=u.v
t.a(a)
return B.m.a3(t.a(b).b,a.b)},
$S:28}
A.e7.prototype={
$1(a){return A.iX(A.ah(a))},
$S:29};(function aliases(){var t=J.aq.prototype
t.be=t.i
t=A.w.prototype
t.bf=t.aC})();(function installTearOffs(){var t=hunkHelpers._static_0,s=hunkHelpers._static_1,r=hunkHelpers._instance_0u,q=hunkHelpers.installStaticTearOff
t(A,"ik","hq",2)
s(A,"iA","hY",3)
r(A.cG.prototype,"gam","bK",19)
q(A,"iU",2,null,["$1$2","$2"],["fK",function(a,b){return A.fK(a,b,u.H)}],30,0)})();(function inheritance(){var t=hunkHelpers.mixin,s=hunkHelpers.inherit,r=hunkHelpers.inheritMany
s(A.q,null)
r(A.q,[A.eq,J.ck,A.bF,J.aA,A.u,A.dt,A.f,A.a9,A.bM,A.X,A.aK,A.aZ,A.ba,A.bN,A.as,A.H,A.dw,A.dn,A.S,A.di,A.bs,A.bt,A.Z,A.cC,A.dQ,A.aN,A.cF,A.aI,A.w,A.bY,A.c6,A.c8,A.dE,A.ca,A.dA,A.cp,A.bG,A.dB,A.cd,A.ab,A.bC,A.dv,A.b0,A.v,A.du,A.K,A.c9,A.cu,A.c1,A.d7,A.aC,A.bS,A.aF,A.bk,A.da,A.bh,A.bj,A.cU,A.cf,A.cg,A.bl,A.d2,A.cK,A.ci,A.bi,A.ch,A.d6,A.aB,A.db,A.dc,A.aM,A.aG,A.bZ,A.dT,A.dH,A.av,A.dG,A.cG])
r(J.ck,[J.bn,J.bo,J.bq,J.aU,J.aW,J.aD,J.aE])
r(J.bq,[J.aq,J.l,A.b_,A.bB])
r(J.aq,[J.cq,J.au,J.a7])
s(J.cl,A.bF)
s(J.de,J.l)
r(J.aD,[J.aT,J.bp])
r(A.u,[A.aX,A.bJ,A.cn,A.cz,A.ct,A.cB,A.br,A.c2,A.a5,A.bL,A.cy,A.bH,A.c7])
r(A.f,[A.bg,A.ag,A.aw])
r(A.bg,[A.Q,A.P,A.Y])
r(A.Q,[A.bI,A.ac,A.cE])
s(A.b2,A.aK)
s(A.aL,A.b2)
s(A.b4,A.aZ)
s(A.bK,A.b4)
s(A.bb,A.bK)
s(A.bd,A.ba)
r(A.as,[A.bc,A.bT])
s(A.be,A.bc)
r(A.H,[A.cj,A.c4,A.c5,A.cx,A.e3,A.e5,A.e9,A.ea,A.dY,A.cX,A.cY,A.d0,A.cZ,A.d_,A.cW,A.cV,A.d1,A.d3,A.d8,A.d9,A.dz,A.cR,A.cL,A.cN,A.d4,A.d5,A.dL,A.dM,A.dN,A.dP,A.dJ,A.dK,A.eh,A.ec,A.ed,A.ee,A.e7])
s(A.aS,A.cj)
r(A.c4,[A.dp,A.cM,A.cO,A.cP,A.cQ,A.dO])
s(A.bD,A.bJ)
r(A.cx,[A.cv,A.aR])
r(A.S,[A.a8,A.cD])
r(A.c5,[A.e4,A.dj,A.dm,A.dF,A.dX,A.dW,A.cS,A.ef,A.eb,A.eg])
s(A.a3,A.bB)
r(A.a3,[A.bO,A.bQ])
s(A.bP,A.bO)
s(A.bz,A.bP)
s(A.bR,A.bQ)
s(A.bA,A.bR)
s(A.bx,A.bz)
s(A.by,A.bA)
s(A.b3,A.cB)
s(A.aH,A.bT)
s(A.co,A.br)
s(A.df,A.c6)
r(A.c8,[A.dh,A.dg])
s(A.dD,A.dE)
r(A.a5,[A.bE,A.bm])
r(A.dA,[A.ao,A.ap,A.a2])
s(A.cc,A.cf)
s(A.b1,A.bl)
t(A.bO,A.w)
t(A.bP,A.X)
t(A.bQ,A.w)
t(A.bR,A.X)
t(A.b4,A.bY)})()
var v={G:typeof self!="undefined"?self:globalThis,typeUniverse:{eC:new Map(),tR:{},eT:{},tPV:{},sEA:[]},mangledGlobalNames:{e:"int",i:"double",al:"num",o:"String",t:"bool",bC:"Null",h:"List",q:"Object",R:"Map",O:"JSObject"},mangledNames:{},types:["h<v>(h<h<v>>)","t(i)","e()","@(@)","~(q?,q?)","t(e)","h<e>()","ar<e>()","@(@,o)","@(o)","~(@,@)","aC(C,e,ao[e?])","~(e)","bS({cancelled:t,finite:t,iterationLimit:t})","i(e,e)","~(h<C>,C,h<C>?)","e(e,C)","e(e)","e(e,aG)","t()","t(av)","~()","t(aB)","o(e)","o(aM)","bh(e)","~(o,h<i>)","i(i,i)","e(ab<e,i>,ab<e,i>)","o(o)","0^(0^,0^)<al>"],interceptorsByTag:null,leafTags:null,arrayRti:Symbol("$ti"),rttc:{"3;":(a,b,c)=>d=>d instanceof A.aL&&a.b(d.a)&&b.b(d.b)&&c.b(d.c)}}
A.hN(v.typeUniverse,JSON.parse('{"a7":"aq","cq":"aq","au":"aq","j3":"b_","bn":{"t":[],"I":[]},"bo":{"I":[]},"bq":{"O":[]},"aq":{"O":[]},"l":{"h":["1"],"O":[],"f":["1"]},"cl":{"bF":[]},"de":{"l":["1"],"h":["1"],"O":[],"f":["1"]},"aA":{"L":["1"]},"aD":{"i":[],"al":[]},"aT":{"i":[],"e":[],"al":[],"I":[]},"bp":{"i":[],"al":[],"I":[]},"aE":{"o":[],"f6":[],"I":[]},"aX":{"u":[]},"bg":{"f":["1"]},"Q":{"f":["1"]},"bI":{"Q":["1"],"f":["1"],"Q.E":"1","f.E":"1"},"a9":{"L":["1"]},"ac":{"Q":["2"],"f":["2"],"Q.E":"2","f.E":"2"},"ag":{"f":["1"],"f.E":"1"},"bM":{"L":["1"]},"aL":{"b2":[],"aK":[]},"bb":{"bK":["1","2"],"b4":["1","2"],"aZ":["1","2"],"bY":["1","2"],"R":["1","2"]},"ba":{"R":["1","2"]},"bd":{"ba":["1","2"],"R":["1","2"]},"bN":{"L":["1"]},"bc":{"as":["1"],"ar":["1"],"f":["1"]},"be":{"bc":["1"],"as":["1"],"ar":["1"],"f":["1"]},"cj":{"H":[],"a6":[]},"aS":{"H":[],"a6":[]},"bD":{"u":[]},"cn":{"u":[]},"cz":{"u":[]},"H":{"a6":[]},"c4":{"H":[],"a6":[]},"c5":{"H":[],"a6":[]},"cx":{"H":[],"a6":[]},"cv":{"H":[],"a6":[]},"aR":{"H":[],"a6":[]},"ct":{"u":[]},"a8":{"S":["1","2"],"f3":["1","2"],"R":["1","2"],"S.K":"1","S.V":"2"},"P":{"f":["1"],"f.E":"1"},"bs":{"L":["1"]},"Y":{"f":["1"],"f.E":"1"},"bt":{"L":["1"]},"b2":{"aK":[]},"b_":{"O":[],"I":[]},"bB":{"O":[]},"a3":{"aV":["1"],"O":[]},"bz":{"w":["i"],"a3":["i"],"h":["i"],"aV":["i"],"O":[],"f":["i"],"X":["i"]},"bA":{"w":["e"],"a3":["e"],"h":["e"],"aV":["e"],"O":[],"f":["e"],"X":["e"]},"bx":{"C":[],"w":["i"],"a3":["i"],"h":["i"],"aV":["i"],"O":[],"f":["i"],"X":["i"],"I":[],"w.E":"i","X.E":"i"},"by":{"eo":[],"w":["e"],"a3":["e"],"h":["e"],"aV":["e"],"O":[],"f":["e"],"X":["e"],"I":[],"w.E":"e","X.E":"e"},"cB":{"u":[]},"b3":{"u":[]},"aN":{"L":["1"]},"aw":{"f":["1"],"f.E":"1"},"aH":{"as":["1"],"ar":["1"],"f":["1"]},"aI":{"L":["1"]},"S":{"R":["1","2"]},"aZ":{"R":["1","2"]},"bK":{"b4":["1","2"],"aZ":["1","2"],"bY":["1","2"],"R":["1","2"]},"as":{"ar":["1"],"f":["1"]},"bT":{"as":["1"],"ar":["1"],"f":["1"]},"cD":{"S":["o","@"],"R":["o","@"],"S.K":"o","S.V":"@"},"cE":{"Q":["o"],"f":["o"],"Q.E":"o","f.E":"o"},"br":{"u":[]},"co":{"u":[]},"i":{"al":[]},"e":{"al":[]},"h":{"f":["1"]},"ar":{"f":["1"]},"o":{"f6":[]},"c2":{"u":[]},"bJ":{"u":[]},"a5":{"u":[]},"bE":{"u":[]},"bm":{"u":[]},"bL":{"u":[]},"cy":{"u":[]},"bH":{"u":[]},"c7":{"u":[]},"cp":{"u":[]},"bG":{"u":[]},"b0":{"hv":[]},"c9":{"ce":[]},"cu":{"ce":[]},"c1":{"ce":[]},"cc":{"cf":[]},"b1":{"bl":[]},"eo":{"h":["e"],"f":["e"]},"C":{"h":["i"],"f":["i"]}}'))
A.hM(v.typeUniverse,JSON.parse('{"bg":1,"a3":1,"bT":1,"c6":2,"c8":2}'))
var u=(function rtii(){var t=A.c_
return{C:t("u"),q:t("C"),Z:t("a6"),M:t("aB"),_:t("cg"),A:t("bl"),r:t("f<bi>"),l:t("f<i>"),U:t("f<@>"),Y:t("f<e>"),W:t("l<v>"),w:t("l<C>"),c:t("l<aB>"),u:t("l<bi>"),k:t("l<bk>"),h:t("l<h<v>>"),B:t("l<h<C>>"),D:t("l<h<i>>"),G:t("l<h<e>>"),O:t("l<ab<e,i>>"),s:t("l<o>"),e:t("l<aG>"),br:t("l<av>"),d:t("l<aM>"),d7:t("l<bZ>"),n:t("l<i>"),b:t("l<@>"),t:t("l<e>"),T:t("bo"),m:t("O"),L:t("a7"),da:t("aV<@>"),ab:t("h<v>(h<h<v>>)"),E:t("h<C>"),V:t("h<h<v>>"),a:t("h<o>"),Q:t("h<av>"),ba:t("h<bZ>"),o:t("h<i>"),j:t("h<@>"),aH:t("h<e>"),v:t("ab<e,i>"),cg:t("R<o,@>"),f:t("R<@,@>"),P:t("bC"),K:t("q"),cY:t("j4"),cD:t("+()"),bz:t("ar<e>"),N:t("o"),R:t("I"),cr:t("au"),bS:t("ag<e>"),J:t("aG"),bd:t("av"),ak:t("aM"),p:t("aw<e>"),y:t("t"),aU:t("t(e)"),i:t("i"),z:t("@"),S:t("e"),bc:t("eY<bC>?"),aQ:t("O?"),x:t("h<C>?"),aL:t("h<@>?"),cO:t("R<o,@>?"),X:t("q?"),aD:t("o?"),g:t("cF?"),cG:t("t?"),F:t("t()?"),I:t("i?"),a3:t("e?"),ae:t("al?"),H:t("al"),cQ:t("~(o,@)")}})();(function constants(){var t=hunkHelpers.makeConstList
B.V=J.ck.prototype
B.a=J.l.prototype
B.r=J.bn.prototype
B.f=J.aT.prototype
B.m=J.aD.prototype
B.i=J.aE.prototype
B.W=J.a7.prototype
B.X=J.bq.prototype
B.b=A.bx.prototype
B.a_=A.by.prototype
B.z=J.cq.prototype
B.t=J.au.prototype
B.A=new A.aS(A.iU(),A.c_("aS<i>"))
B.B=new A.c1()
B.C=new A.c9()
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

B.h=new A.df()
B.J=new A.cp()
B.o=new A.dt()
B.K=new A.cu()
B.p=new A.cd("")
B.d=new A.ao(0,"converged")
B.j=new A.ao(1,"iterationLimit")
B.k=new A.ao(2,"cancelled")
B.e=new A.ao(3,"numericalFailure")
B.L=new A.ch(64,16,30,1000,1e-8,1e-7,1e-10,1/0)
B.M=new A.a2(0,"targetReached")
B.w=new A.a2(1,"stationary")
B.N=new A.a2(2,"noProgress")
B.O=new A.a2(3,"iterationLimit")
B.P=new A.a2(4,"cancelled")
B.Q=new A.a2(5,"deadlineExceeded")
B.R=new A.a2(6,"numericalFailure")
B.S=new A.a2(7,"staleRevision")
B.T=new A.ci(100,1000,0.001,1e-8,1e-14,1e-14,1e-10,96,262144)
B.n=new A.ap(0,"satisfied")
B.q=new A.ap(1,"iterationLimit")
B.U=new A.ap(2,"cancelled")
B.l=new A.ap(4,"stalled")
B.c=new A.ap(5,"numericalFailure")
B.x=new A.ap(6,"staleRevision")
B.Y=new A.dg(null)
B.Z=new A.dh(null)
B.ab=t([],u.u)
B.y=t([],u.t)
B.a1=new A.aL(0,0,0)
B.a0={}
B.a2=new A.be(B.a0,0,A.c_("be<e>"))
B.a3=A.ei("j0")
B.a4=A.ei("C")
B.a5=A.ei("eo")
B.a6=A.ei("q")
B.a7=new A.aF(0,0,0)
B.a8=new A.aF(0,0,1)
B.a9=new A.aF(0,1,0)
B.aa=new A.aF(1,0,0)})();(function staticFields(){$.dC=null
$.T=A.d([],A.c_("l<q>"))
$.f7=null
$.dq=0
$.dr=A.ik()
$.eS=null
$.eR=null
$.fI=null
$.fF=null
$.fN=null
$.e0=null
$.e6=null
$.eG=null
$.dI=A.d([],A.c_("l<h<q>?>"))})();(function lazyInitializers(){var t=hunkHelpers.lazyFinal
t($,"j2","fQ",()=>A.e1("_$dart_dartClosure"))
t($,"j1","eL",()=>A.e1("_$dart_dartClosure_dartJSInterop"))
t($,"ji","h0",()=>A.d([new J.cl()],A.c_("l<bF>")))
t($,"j6","fR",()=>A.af(A.dx({
toString:function(){return"$receiver$"}})))
t($,"j7","fS",()=>A.af(A.dx({$method$:null,
toString:function(){return"$receiver$"}})))
t($,"j8","fT",()=>A.af(A.dx(null)))
t($,"j9","fU",()=>A.af(function(){var $argumentsExpr$="$arguments$"
try{null.$method$($argumentsExpr$)}catch(s){return s.message}}()))
t($,"jc","fX",()=>A.af(A.dx(void 0)))
t($,"jd","fY",()=>A.af(function(){var $argumentsExpr$="$arguments$"
try{(void 0).$method$($argumentsExpr$)}catch(s){return s.message}}()))
t($,"jb","fW",()=>A.af(A.fb(null)))
t($,"ja","fV",()=>A.af(function(){try{null.$method$}catch(s){return s.message}}()))
t($,"jf","h_",()=>A.af(A.fb(void 0)))
t($,"je","fZ",()=>A.af(function(){try{(void 0).$method$}catch(s){return s.message}}()))
t($,"jh","ej",()=>A.fL(B.a6))
t($,"j5","eM",()=>{A.hr()
return $.dq})
t($,"jg","W",()=>A.hp(0))})();(function nativeSupport(){!function(){var t=function(a){var n={}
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
hunkHelpers.setOrUpdateInterceptorsByTag({ArrayBuffer:A.b_,SharedArrayBuffer:A.b_,ArrayBufferView:A.bB,Float64Array:A.bx,Int32Array:A.by})
hunkHelpers.setOrUpdateLeafTags({ArrayBuffer:true,SharedArrayBuffer:true,ArrayBufferView:false,Float64Array:true,Int32Array:true})
A.a3.$nativeSuperclassTag="ArrayBufferView"
A.bO.$nativeSuperclassTag="ArrayBufferView"
A.bP.$nativeSuperclassTag="ArrayBufferView"
A.bz.$nativeSuperclassTag="ArrayBufferView"
A.bQ.$nativeSuperclassTag="ArrayBufferView"
A.bR.$nativeSuperclassTag="ArrayBufferView"
A.bA.$nativeSuperclassTag="ArrayBufferView"})()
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
var t=A.iS
if(typeof dartMainRunner==="function"){dartMainRunner(t,[])}else{t([])}})})()