// SPDX-License-Identifier: BSD-3-Clause
// Independent C99 support routines for generated programs, never a BASIC VM.
import {rawMemoryPrototypes, structureViewPrototypes} from './raw-memory.mjs';

export default function runtime(webVduLocals = false, wasmAccumulatorLocals = false, wasmArrayDescriptors = false,
    wasmStringViews = false, nativeApp = false, wasmStringWrites = false, wasmWorkspaceCommands = false,
    wasmStructureViews = false, webVduMetricScopes = false, webVduSnapshots = false, wasmArrayBindings = false) {
const terminate = nativeApp ? 'cb_app_terminate' : 'exit';
const restoreWebVdu = webVduLocals ? `
        if(r->array==8){cb_platform_graphics_request(65,r->saved.web_vdu,2,NULL,0);free(r);continue;}` : '';
const restoreAccumulator = wasmAccumulatorLocals ? `
        if(r->array==9){cb_wasm_restore_accumulator(r->address);free(r);continue;}` : '';
const discardAccumulator = wasmAccumulatorLocals ? `
        if(record->array==9){free(record->address);free(record);continue;}` : '';
const restoreWebMetric = webVduMetricScopes ? `
        if(r->array==10){cb_finish_web_metric(r,1);continue;}` : '';
const discardWebMetric = webVduMetricScopes ? `
        if(record->array==10){cb_finish_web_metric(record,0);continue;}` : '';
const descriptorDeclarations = wasmArrayDescriptors ? `
static size_t cb_wasm_descriptor_overrides;
static size_t cb_wasm_descriptor_visible_length(cb_var *variable);
static cb_value cb_wasm_descriptor_read(cb_var *variable);
static void cb_wasm_descriptor_reset(cb_var *variable);
static void cb_wasm_descriptor_forget(cb_var *items);` : '';
const descriptorRead = wasmArrayDescriptors ? `
    if(variable->kind==2 && cb_wasm_descriptor_overrides)return cb_wasm_descriptor_read(variable);` : '';
const descriptorReset = wasmArrayDescriptors ? `
    if(variable->kind==2 && cb_wasm_descriptor_overrides)cb_wasm_descriptor_reset(variable);` : '';
const bindingForget = wasmArrayBindings ? '\n        cb_wasm_array_forget(array->items);' : '';
const descriptorForget = wasmArrayDescriptors ? '\n        cb_wasm_descriptor_forget(array->items);' : '';
const descriptorLength = wasmArrayDescriptors ? 'visible' : 'text->length';
const descriptorMeasure = wasmArrayDescriptors ? 'const size_t visible=cb_wasm_descriptor_visible_length(&array->items[i]);' : '';
const resetStringView = pointer => wasmStringViews ? ` ${pointer}->logical_address=0;` : '';
const stringViewField = wasmStringViews ? ' int64_t logical_address;' : '';
const stringViewPrototype = wasmStringViews ? '\nstatic void cb_wasm_string_view_forget(cb_string *text);' : '';
const releaseString = wasmStringViews ? '{ cb_wasm_string_view_forget(value.text); free(value.text); }' : 'free(value.text);';
return String.raw`
/* Original CrispBASIC compiled runtime, BSD-3-Clause. */
#ifdef CB_REAL_BINARY64
#define fabsl fabs
#define fmodl fmod
#define truncl trunc
#define floorl floor
#define powl pow
#define sqrtl sqrt
#define sinl sin
#define cosl cos
#define tanl tan
#define asinl asin
#define acosl acos
#define atanl atan
#define expl exp
#define logl log
#define log10l log10
#define strtold strtod
#endif
typedef struct cb_string { size_t references, length;${stringViewField} unsigned char data[]; } cb_string;${stringViewPrototype}
typedef struct { int string; long double number; cb_string *text; int integer; int64_t whole; } cb_value;
typedef struct { int kind, defined; cb_value value; } cb_var;
typedef struct { int kind; size_t dimensions, count; size_t *bounds; cb_var *items; } cb_array;${descriptorDeclarations}${wasmArrayBindings ? '\nstatic void cb_wasm_array_forget(cb_var *items);' : ''}
#ifdef CB_HAS_STRUCTS
typedef struct cb_struct cb_struct;
typedef struct { cb_struct *ptr; int local_null; } cb_struct_var;
typedef struct cb_struct_array cb_struct_array;
typedef struct { cb_struct_array *ptr; int declared; } cb_struct_array_var;
static void cb_struct_release(cb_struct *s);
static cb_struct *cb_struct_retain(cb_struct *s);
static void cb_struct_bind(cb_struct_var *slot, cb_struct *s);
${webVduSnapshots ? 'static void cb_release_web_vdu_snapshot(int32_t ticket);\n' : ''}static void cb_struct_array_release(cb_struct_array *sa);
static cb_struct_array *cb_struct_array_retain(cb_struct_array *sa);
static void cb_struct_array_bind(cb_struct_array_var *slot, cb_struct_array *sa);
#endif
typedef struct cb_scope_record {
    int array; void *address;
    union { cb_var scalar; cb_array vector;${webVduLocals || webVduMetricScopes ? '\n        int32_t web_vdu[2];' : ''}
#ifdef CB_HAS_STRUCTS
        cb_struct_var structure;
        cb_struct_array_var struct_array;
#endif
    } saved;
    struct cb_scope_record *next;
} cb_scope_record;
${webVduLocals || webVduMetricScopes ? `static void cb_platform_graphics_request(int32_t operation, const int32_t *args,
    int32_t arg_count, int32_t *results, int32_t result_count);\n` : ''}${webVduMetricScopes ? 'static void cb_finish_web_metric(cb_scope_record *record, int restore);\n' : ''}${wasmAccumulatorLocals ? 'static void cb_wasm_restore_accumulator(void *saved);\n' : ''}/* *LOWERCASE (liston bit 3): bbeval.c con() then also reads a lowercase e
 * as the exponent (VAL, INPUT, READ, EVAL), and bbmain.c tokit()/lexan()
 * tokenise lowercase keywords in EVAL text. Constant 0 unless the program
 * can set it. */
#ifdef CB_HAS_LOWERCASE
static int cb_lowercase;
#else
#define cb_lowercase 0
#endif
${rawMemoryPrototypes}${wasmStructureViews ? structureViewPrototypes : ''}#ifdef CB_HAS_STRUCTS
static void cb_capture_struct(cb_scope_record **scope, cb_struct_var *slot);
static void cb_capture_struct_array(cb_scope_record **scope, cb_struct_array_var *slot);
#endif
#ifdef CB_PRIVATE_BINDINGS
typedef union { cb_var scalar; cb_array vector;
#ifdef CB_HAS_STRUCTS
    cb_struct *structure;
#endif
} cb_private_value;
typedef struct { int array; void *address; cb_private_value value; } cb_private_slot;
typedef struct { int active; size_t count; cb_private_slot *slots; } cb_private_site;
#endif
static const long double cb_pi = 3.141592653589793238462643383279502884L;
static uint32_t cb_time_offset;
static uint32_t cb_column;
static unsigned int cb_print_width;
static unsigned char cb_width;
/* @% is an ordinary localizable integer binding, with observable formatting
 * effects and the BBC initial value. It must not become an unrelated user var. */
static cb_var cb_format_control = {1, 1, {0, 2314, NULL, 1, 2314}};
#ifdef CB_HAS_ERROR_TRAPPING
static int32_t cb_basic_line;
static void cb_try_trap_fail(const char *message);
#endif
#ifdef CB_HAS_LIBRARIES
/* Static linkage of INSTALLed libraries. A unit's routines are visible once
 * an INSTALL of it has run; cb_library_module holds the path string of its
 * latest INSTALL, which REPORT$ names. Library records are encoded as
 * ((unit + 1) << 16) | record in cb_basic_line; their ERL is 0. */
static unsigned char cb_library_installed[CB_LIBRARY_COUNT];
static cb_string *cb_library_module[CB_LIBRARY_COUNT];
static int32_t cb_err_module = -1;
#endif
static void cb_fail(const char *message) {
#ifdef CB_HAS_ERROR_TRAPPING
    cb_try_trap_fail(message);
#endif
    fprintf(stderr, "BASIC line %lu: %s\n", cb_line, message);
    ${terminate}(1);
}
#if defined(__AVR__) && !defined(CB_HAS_ERROR_TRAPPING)
static void cb_fail_flash(PGM_P message) {
    fprintf_P(stderr, PSTR("BASIC line %lu: %S\n"), cb_line, message);
    ${terminate}(1);
}
#endif
static void *cb_allocate(size_t bytes) {
    void *p = malloc(bytes ? bytes : 1);
    if (!p) cb_fail_literal("out of memory");
    return p;
}
#if defined(CB_REAL_BINARY64) && (defined(__AVR__) || defined(CB_TEST_AVR_DECIMAL))
/* avr-libc's floating printf only supports binary32, even in a double64
 * multilib. This original formatter uses exact unsigned integer ratios and
 * rounds once, to nearest with ties to even. No floating approximation or
 * reduced-precision libc conversion enters nine-digit output. */
#define CB_EXACT_DECIMAL_FORMAT 1
#if defined(__WITH_LIBF7_LIBGCC__) || defined(CB_TEST_AVR_DECIMAL)
/* GCC's AVR libf7 has a weak double packer that rounds halfway cases up and
 * rounds before aligning subnormals. Supply original nearest-even packing at
 * that ABI boundary. The documented libf7 representation is flags, seven
 * little-endian significand bytes, then a little-endian signed exponent.
 * This code is original; no GCC implementation is incorporated. */
uint64_t __f7_get_double(const void *source) {
    const unsigned char *bytes = source;
    uint64_t significand = 0, fraction, remainder, halfway;
    uint64_t sign = (uint64_t)(bytes[0] & 1u) << 63;
    uint16_t stored = (uint16_t)bytes[8] | (uint16_t)bytes[9] << 8;
    int32_t exponent = stored > INT16_MAX ? (int32_t)stored - 65536L : stored;
    unsigned int shift;
    if (bytes[0] & 4u) return sign | UINT64_C(0x7ff8000000000000);
    if (bytes[0] & 128u) return sign | UINT64_C(0x7ff0000000000000);
    memcpy(&significand, bytes + 1, 7);
    if (!significand || exponent < -1075) return sign;
    if (exponent >= 1024) return sign | UINT64_C(0x7ff0000000000000);
    shift = exponent < -1022 ? (unsigned int)(-exponent - 1019) : 3;
    fraction = significand >> shift;
    halfway = UINT64_C(1) << (shift - 1);
    remainder = significand & ((halfway << 1) - 1);
    if (remainder > halfway || (remainder == halfway && (fraction & 1))) ++fraction;
    if (exponent < -1022) return sign | fraction;
    if (fraction == (UINT64_C(1) << 53)) { fraction >>= 1; ++exponent; }
    if (exponent >= 1024) return sign | UINT64_C(0x7ff0000000000000);
    return sign | (uint64_t)(exponent + 1023) << 52 | (fraction & UINT64_C(0xfffffffffffff));
}
#endif
typedef struct { uint32_t *word; size_t used, capacity; } cb_decimal_big;
static cb_decimal_big cb_decimal_new(size_t capacity) {
    cb_decimal_big value;
    if (capacity > SIZE_MAX / sizeof(uint32_t)) cb_fail("decimal conversion too large");
    value.word = cb_allocate(capacity * sizeof(uint32_t));
    memset(value.word, 0, capacity * sizeof(uint32_t));
    value.used = 0; value.capacity = capacity; return value;
}
static void cb_decimal_trim(cb_decimal_big *value) {
    while (value->used && !value->word[value->used - 1]) --value->used;
}
static void cb_decimal_set(cb_decimal_big *value, uint64_t number) {
    value->word[0] = (uint32_t)number; value->word[1] = (uint32_t)(number >> 32);
    value->used = 2; cb_decimal_trim(value);
}
static void cb_decimal_small(cb_decimal_big *value, uint32_t multiplier, uint32_t addend) {
    size_t i; uint32_t carry = addend;
    for (i = 0; i < value->used; ++i) {
        /* Decimal multiplication only needs a factor of ten. Two 16-bit
         * halves avoid expensive 64-bit arithmetic on an eight-bit AVR. */
        uint32_t low = (value->word[i] & 65535u) * multiplier + carry;
        uint32_t high = (value->word[i] >> 16) * multiplier + (low >> 16);
        value->word[i] = (low & 65535u) | (high << 16); carry = high >> 16;
    }
    if (carry) {
        if (value->used == value->capacity) cb_fail("decimal conversion too large");
        value->word[value->used++] = (uint32_t)carry;
    }
}
static void cb_decimal_left(cb_decimal_big *value, size_t shift) {
    size_t words = shift / 32, i; unsigned int bits = (unsigned int)(shift % 32);
    uint32_t carry = 0;
    if (!value->used || !shift) return;
    if (value->used + words + (bits != 0) > value->capacity) cb_fail("decimal conversion too large");
    memmove(value->word + words, value->word, value->used * sizeof(uint32_t));
    memset(value->word, 0, words * sizeof(uint32_t)); value->used += words;
    if (bits) {
        for (i = words; i < value->used; ++i) {
            uint32_t old = value->word[i];
            value->word[i] = (old << bits) | carry; carry = old >> (32 - bits);
        }
        if (carry) value->word[value->used++] = carry;
    }
}
static int cb_decimal_compare(const cb_decimal_big *a, const cb_decimal_big *b) {
    size_t i;
    if (a->used != b->used) return a->used > b->used ? 1 : -1;
    for (i = a->used; i-- > 0;) if (a->word[i] != b->word[i]) return a->word[i] > b->word[i] ? 1 : -1;
    return 0;
}
static void cb_decimal_subtract(cb_decimal_big *a, const cb_decimal_big *b) {
    size_t i; uint32_t borrow = 0;
    for (i = 0; i < a->used; ++i) {
        uint32_t old = a->word[i], part = i < b->used ? b->word[i] : 0;
        a->word[i] = old - part - borrow;
        borrow = old < part || (borrow && old == part);
    }
    cb_decimal_trim(a);
}
/* Exact binary64 conversion for the BBC numeric format modes. Precision is
 * significant digits for general output and fractional digits for E/F. The
 * integer ratio is rounded once, including ties to even and negative zero. */
static void cb_decimal_character(char *buffer,size_t capacity,size_t *used,char ch) {
    if(*used+1<capacity)buffer[*used]=ch;
    ++*used;
}
static size_t cb_decimal_format_control(char *buffer,size_t capacity,double value,unsigned int mode,unsigned int precision) {
    uint64_t encoding,mantissa;int exponent2,exponent10=0,negative,comparison,i,requested,length;
    cb_decimal_big numerator,denominator;char *digits;size_t used=0;
    int scientific;
    memcpy(&encoding,&value,sizeof encoding);negative=(int)(encoding>>63);
    exponent2=(int)((encoding>>52)&2047);mantissa=encoding&UINT64_C(0xfffffffffffff);
    if(exponent2==2047)cb_fail("nonfinite number cannot be formatted");
    if(!exponent2&&!mantissa) {
        digits=cb_allocate(1);digits[0]='0';length=1;
    } else {
        if(exponent2){mantissa|=UINT64_C(1)<<52;exponent2-=1075;}else exponent2=-1074;
        numerator=cb_decimal_new(36);denominator=cb_decimal_new(36);
        cb_decimal_set(&numerator,mantissa);cb_decimal_set(&denominator,1);
        if(exponent2>=0)cb_decimal_left(&numerator,(size_t)exponent2);
        else cb_decimal_left(&denominator,(size_t)-exponent2);
        if(cb_decimal_compare(&numerator,&denominator)>=0) {
            cb_decimal_small(&denominator,10,0);
            while(cb_decimal_compare(&numerator,&denominator)>=0){++exponent10;cb_decimal_small(&denominator,10,0);}
            cb_decimal_small(&numerator,10,0);
        } else while(cb_decimal_compare(&numerator,&denominator)<0){--exponent10;cb_decimal_small(&numerator,10,0);}
        requested=mode==2?exponent10+(int)precision+1:mode==1?(int)precision+1:(int)precision;
        length=requested>0?requested:1;digits=cb_allocate((size_t)length);
        if(requested<=0) {
            /* Less than one retained significant digit: compare to half of
             * the last fixed decimal place. An exact halfway rounds to 0. */
            comparison=-1;
            if(!requested){cb_decimal_left(&numerator,1);cb_decimal_small(&denominator,10,0);comparison=cb_decimal_compare(&numerator,&denominator);}
            digits[0]=comparison>0?'1':'0';exponent10=comparison>0?-(int)precision:0;
        } else {
            for(i=0;i<length;++i) {
                digits[i]='0';
                while(cb_decimal_compare(&numerator,&denominator)>=0){cb_decimal_subtract(&numerator,&denominator);++digits[i];}
                if(i+1<length)cb_decimal_small(&numerator,10,0);
            }
            cb_decimal_left(&numerator,1);comparison=cb_decimal_compare(&numerator,&denominator);
            if(comparison>0||(comparison==0&&((digits[length-1]-'0')&1))) {
                for(i=length-1;i>=0&&digits[i]=='9';--i)digits[i]='0';
                if(i>=0)++digits[i];else{digits[0]='1';++exponent10;}
            }
        }
        free(numerator.word);free(denominator.word);
    }
    if(mode==0||mode==3)while(length>1&&digits[length-1]=='0')--length;
    scientific=mode==1||((mode==0||mode==3)&&(exponent10<-4||exponent10>=(int)precision));
    if(negative)cb_decimal_character(buffer,capacity,&used,'-');
    if(scientific) {
        int places=mode==1?(int)precision:length-1,exponent=exponent10,count=0;
        size_t exponent_start;char exponent_digits[4];
        cb_decimal_character(buffer,capacity,&used,digits[0]);
        if(places)cb_decimal_character(buffer,capacity,&used,'.');
        for(i=1;i<=places;++i)cb_decimal_character(buffer,capacity,&used,i<length?digits[i]:'0');
        cb_decimal_character(buffer,capacity,&used,'E');exponent_start=used;
        if(exponent<0){cb_decimal_character(buffer,capacity,&used,'-');exponent=-exponent;}
        do{exponent_digits[count++]=(char)('0'+exponent%10);exponent/=10;}while(exponent);
        while(count)cb_decimal_character(buffer,capacity,&used,exponent_digits[--count]);
        if(mode==1)while(used-exponent_start<3)cb_decimal_character(buffer,capacity,&used,' ');
    } else {
        int places=mode==2?(int)precision:length-exponent10-1;
        if(exponent10<0)cb_decimal_character(buffer,capacity,&used,'0');
        else for(i=0;i<=exponent10;++i)cb_decimal_character(buffer,capacity,&used,i<length?digits[i]:'0');
        if(places>0)cb_decimal_character(buffer,capacity,&used,'.');
        for(i=1;i<=places;++i) {
            int index=exponent10+i;
            cb_decimal_character(buffer,capacity,&used,index>=0&&index<length?digits[index]:'0');
        }
    }
    free(digits);
    if(capacity)buffer[used<capacity?used:capacity-1]=0;
    return used;
}
static size_t cb_decimal_format(char *buffer,size_t capacity,double value) {
    return cb_decimal_format_control(buffer,capacity,value,0,9);
}
#endif
static cb_value cb_real_value(long double number) {
    cb_value v; v.string=0; v.number=number; v.text=NULL;v.integer=0;v.whole=0;
#ifndef CB_REAL_BINARY64
    /* The extended BBC numeric representation shares positive real zero's
     * zero tag with integer zero. Binary64 keeps its explicit real tag. */
    if(number==0&&!signbit(number))v.integer=1;
#endif
    return v;
}
static cb_value cb_number_value(long double number) {
    if (!isfinite(number)) cb_fail_literal("numeric overflow or domain error");
    return cb_real_value(number);
}
static cb_value cb_integer_value(int64_t number){cb_value v=cb_number_value((long double)number);v.integer=1;v.whole=number;return v;}
static cb_value cb_arithmetic_value(long double number) {
#ifndef CB_REAL_BINARY64
    /* The native x87 math() epilogue normalizes exponent-zero arithmetic
     * results, including negative zero and subnormals, to integer zero.
     * Literal parsing, unary negation and storage have separate rules; exact
     * integer arithmetic and zero-operand multiplication return before this
     * epilogue. Binary64's explicit real tag retains signed zero/subnormals. */
    if(fabsl(number)<LDBL_MIN)return cb_integer_value(0);
#endif
    return cb_number_value(number);
}
/* Original numeric-text conversion. BBC BASIC scales separately accumulated
 * whole and fractional digits through ascending binary powers of ten;
 * replacing that evaluation order with strtod changes observable results. */
static uint64_t cb_decimal_digits(const char **cursor,uint32_t *count,uint32_t *discarded) {
    uint64_t value=0;*count=0;*discarded=0;
    while(**cursor>='0'&&**cursor<='9') {
        unsigned int digit=(unsigned int)(*(*cursor)++-'0');++*count;
        if(*discarded||value>UINT64_MAX/10||
            (value==UINT64_MAX/10&&digit>UINT64_MAX%10))++*discarded;
        else value=value*10+digit;
    }
    return value;
}
static long double cb_decimal_scale(long double value,int64_t exponent) {
#ifdef CB_REAL_BINARY64
    static const long double powers[]={1E1L,1E2L,1E4L,1E8L,1E16L,1E32L,1E64L,1E128L,1E256L};
    const int64_t limit=512;
#else
    static const long double powers[]={1E1L,1E2L,1E4L,1E8L,1E16L,1E32L,1E64L,1E128L,1E256L,1E512L,1E1024L,1E2048L,1E4096L};
    const int64_t limit=8192;
#endif
    unsigned int bit=0;int divide=exponent<0;
    if(exponent>=limit)cb_fail_literal("number too big");
    if(exponent<=-limit)return 0;
    if(divide)exponent=-exponent;
    while(exponent) {
        if(exponent&1)value=divide?value/powers[bit]:value*powers[bit];
        exponent>>=1;++bit;
    }
    return value;
}
static cb_value cb_numeric_text(const char *text) {
    const char *cursor=text;uint32_t count,discarded;uint64_t whole,fraction;
    int negative=0,real;long double value;int64_t exponent;
    while(*cursor==' ')++cursor;
    if(*cursor=='-'||*cursor=='+')negative=*cursor++=='-';
    whole=cb_decimal_digits(&cursor,&count,&discarded);
    real=discarded||whole>(uint64_t)INT64_MAX||*cursor=='.';
    value=(long double)whole;
    if(discarded)value=cb_decimal_scale(value,discarded);
    if(*cursor=='.') {
        ++cursor;fraction=cb_decimal_digits(&cursor,&count,&discarded);
        value+=cb_decimal_scale((long double)fraction,(int64_t)discarded-count);
    }
    if(*cursor=='E'||(cb_lowercase&&*cursor=='e')) {
        int exponentNegative=0;uint32_t bits;
        real=1;++cursor;
        if(*cursor=='-'||*cursor=='+')exponentNegative=*cursor++=='-';
        fraction=cb_decimal_digits(&cursor,&count,&discarded);
        bits=(uint32_t)fraction;if(exponentNegative)bits=0u-bits;
        exponent=bits<=INT32_MAX?(int64_t)bits:(int64_t)bits-INT64_C(4294967296);
        value=cb_decimal_scale(value,exponent);
        if(!isfinite(value))cb_fail_literal("number too big");
    }
    if(!real)return cb_integer_value(negative?-(int64_t)whole:(int64_t)whole);
    /* Unsigned decimal digits can produce +infinity. An explicit exponent
     * or the subtraction used for a negative VAL checks the result. */
    if(negative&&!isfinite(value))cb_fail_literal("number too big");
    return cb_real_value(negative?0-value:value);
}
static cb_value cb_string_value(const unsigned char *bytes, size_t length) {
    cb_value v;
    if (length > SIZE_MAX - sizeof(cb_string) - 1) cb_fail_literal("string too long");
    v.string=1; v.number=0; v.integer=0;v.whole=0;v.text=cb_allocate(sizeof(cb_string)+length+1);
    v.text->references=1; v.text->length=length;${resetStringView('v.text')}
    if (length) memcpy(v.text->data,bytes,length);
    v.text->data[length]=0;
    return v;
}
static cb_value cb_copy(cb_value value) {
    if(value.string && value.text) value.text->references++;
    return value;
}${wasmStringWrites ? `
static cb_value cb_read_value(cb_value value) {
    if(value.string && value.text->logical_address)
        return cb_string_value(value.text->data, value.text->length);
    return cb_copy(value);
}` : ''}
static void cb_release(cb_value value) {
    if(value.string && value.text && --value.text->references==0) ${releaseString}
}
static long double cb_number(cb_value value) {
    if(value.string) cb_fail_literal("type mismatch: number required");
    return value.number;
}
static cb_string *cb_text(cb_value value) {
    if(!value.string) cb_fail_literal("type mismatch: string required");
    return value.text;
}
static int32_t cb_int32(long double value) {
    long double r;
    if(isinf(value))cb_fail_literal("number too big for integer conversion");
    if(!isfinite(value)) cb_fail_literal("integer conversion overflow");
    r=fmodl(truncl(value),4294967296.0L);
    if(r<0)r+=4294967296.0L;
    if(r>=2147483648.0L)r-=4294967296.0L;
    return (int32_t)r;
}
static int64_t cb_int64(long double value) {
    long double r;
    if(isnan(value))cb_fail_literal("integer conversion overflow");
    r=truncl(value);
#ifdef CB_NATIVE_AARCH64
    /* The qualified native AArch64 BBCSDL build saturates real-to-integer
     * expression conversions. Spell that result explicitly, without using
     * an out-of-range C cast. The portable binary64 profile instead keeps
     * the WASM reference's checked conversion, including on Pico and Uno. */
    if(r >= 9223372036854775808.0L)return INT64_MAX;
    if(r < -9223372036854775808.0L)return INT64_MIN;
#else
    if(r < -9223372036854775808.0L || r >= 9223372036854775808.0L)
        cb_fail_literal("number too big for integer conversion");
#endif
    return (int64_t)r;
}
static int64_t cb_as_int64(cb_value value){if(value.string)cb_fail("number required");return value.integer?value.whole:cb_int64(value.number);}
static int32_t cb_as_int32(cb_value value){uint32_t bits=(uint32_t)(uint64_t)cb_as_int64(value);return bits<=INT32_MAX?(int32_t)bits:(int32_t)((int64_t)bits-INT64_C(4294967296));}
#ifdef CB_NATIVE_ARMV7
static int64_t cb_armv7_assignment_integer(cb_value value) {
    long double real,magnitude;uint64_t bits;
    if(value.integer)return value.whole;
    real=truncl(cb_number(value));magnitude=real<0?-real:real;
    if(isnan(magnitude))cb_fail_literal("integer conversion overflow");
    /* Match the native ARM EABI magnitude conversion without an undefined
     * out-of-range signed cast. Expression conversions still use cb_int64. */
    bits=magnitude>=18446744073709551616.0L?UINT64_MAX:(uint64_t)magnitude;
    if(real<0)bits=UINT64_C(0)-bits;
    return bits<=INT64_MAX?(int64_t)bits:-INT64_C(1)-(int64_t)(UINT64_MAX-bits);
}
#endif
static cb_value cb_zero(int kind) {
    return kind==2 ? cb_string_value((const unsigned char *)"",0) : cb_integer_value(0);
}
static void cb_ensure(cb_var *variable) {
    if(!variable->defined){variable->value=cb_zero(variable->kind);variable->defined=1;}
}
static cb_value cb_get(cb_var *variable) {
#ifdef CB_HAS_RAW_MEMORY
    if(cb_raw_pending)cb_raw_pending_var(variable,0);
#endif
    if(!variable->defined)cb_fail_literal("no such variable");${descriptorRead}
    return ${wasmStringWrites ? 'cb_read_value' : 'cb_copy'}(variable->value);
}
static void cb_set(cb_var *variable, cb_value value) {
    if((variable->kind==2)!=value.string)cb_fail_literal("type mismatch in assignment");
#ifdef CB_HAS_RAW_MEMORY
    if(cb_raw_pending)cb_raw_pending_var(variable,1);
#endif
    if(!value.string) {
        if(variable->kind==1||variable->kind==5) {
#ifdef CB_NATIVE_ARMV7
            int64_t integer=cb_armv7_assignment_integer(value);
#else
            int64_t integer=cb_as_int64(value);
#endif
            if(integer<INT32_MIN||integer>INT32_MAX)cb_fail_literal("number too big for integer assignment");
            /* Byte stores first require the same checked signed-32 value as
             * integer stores, then retain its low eight bits. This is not a
             * bitwise conversion that silently wraps an out-of-range input. */
            value=cb_integer_value(variable->kind==5?(uint8_t)integer:integer);
        }
        else if(variable->kind==4) {
            /* An AArch64 expression saturates at the int64 bound, but a
             * typed store rejects an infinite source on all profiles. */
            if(isinf(value.number))cb_fail_literal("number too big");
            value=cb_integer_value(cb_as_int64(value));
        }
        else if(variable->kind==3) {
            double stored=(double)value.number;uint64_t encoding;
            if(isinf(stored))cb_fail_literal("number too big");
            memcpy(&encoding,&stored,sizeof encoding);
            /* BBC eight-byte storage reserves a zero high word for integer
             * zero. Tiny positive doubles canonicalize; negative zero and
             * negative subnormals retain their real representation. */
            value=(encoding>>32)==0?cb_integer_value(0):cb_number_value(stored);
        }
        /* Unsuffixed numeric storage retains exact integer expression values. */
    }${descriptorReset}
    if(variable->defined)cb_release(variable->value);
    variable->value=value;variable->defined=1;
}

static void cb_swap(cb_var *a,cb_var *b) {
    cb_value va=cb_get(a),vb=cb_get(b);
    if(a->kind!=b->kind)cb_fail("type mismatch in SWAP");
    cb_set(a,vb);cb_set(b,va);
}
static void cb_swap_array(cb_array *a,cb_array *b,int a_kind,int b_kind) {
    cb_array saved;
    /* Name lookup precedes this operation. Existing null bindings can be
     * exchanged; their negative marker does not encode the declared type. */
    if(a_kind!=b_kind)cb_fail("type mismatch in SWAP");
    saved=*a;*a=*b;*b=saved;
}
static int32_t cb_slice_parameter(cb_value value) {
    /* Native AArch64 uses its saturating real conversion here as well as in
     * bitwise expressions. The other qualified profiles check the int64 range
     * before narrowing to signed 32 bits. */
#ifndef CB_NATIVE_AARCH64
    if(!value.integer) {
        long double whole=truncl(cb_number(value));
        if(whole < -9223372036854775808.0L || whole >= 9223372036854775808.0L)
            cb_fail("number too big for slice parameter");
    }
#endif
    return cb_as_int32(value);
}
/* An integer operand (the reference's expri), with the slice parameter's
 * range contract: RESTORE +n. */
static int32_t cb_integer_operand(cb_value value) {
#ifndef CB_NATIVE_AARCH64
    if(!value.integer) {
        long double whole=truncl(cb_number(value));
        if(whole < -9223372036854775808.0L || whole >= 9223372036854775808.0L)
            cb_fail_literal("number too big");
    }
#endif
    return cb_as_int32(value);
}
static void cb_slice_target(cb_var *target) {
    if(!target->defined)cb_fail_literal("no such variable");
    if(target->kind!=2)cb_fail("type mismatch");
}
static void cb_slice_assign(cb_var *target,int mode,int32_t a,int32_t b,int has_b,cb_value rhs) {
    if(target->kind!=2||!rhs.string)cb_fail("type mismatch");
    cb_value cur=cb_get(target);
    size_t len=cur.text->length, rlen=rhs.text->length;
    int32_t requested=mode==1?(has_b?b:INT32_MAX):a;
    size_t start=0, count;
    if(requested < -1)cb_fail("slice lengths below -1 are outside the compiled subset");
    if(mode==1) {
        if(a<1 || (uint64_t)a>len) {
            cb_release(cur);cb_release(rhs);return;
        }
        start=(size_t)a-1;
    }
    /* Exactly -1 means one less than the complete target string length. */
    count=requested==-1?(len?len-1:0):(size_t)requested;
    if(rlen<count)count=rlen;
    if(count>len-start)count=len-start;
    /* RIGHT$ aligns the actual replacement, including a short RHS. */
    if(mode==2)start=len-count;
    unsigned char *buf=cb_allocate(len);
    memcpy(buf,cur.text->data,len);
    if(count)memcpy(buf+start,rhs.text->data,count);
    cb_value next=cb_string_value(buf,len);
    free(buf);
    cb_release(cur);cb_release(rhs);
    cb_set(target,next);
}
static void cb_free_array(cb_array *array) {
    size_t i;
#ifdef CB_ARRAY_REFERENCES
    /* A binding, saved parameter, or staged actual owns one reference. Array
     * expression snapshots are borrowed only for the enclosing statement. */
    if(array->dimensions && --array->bounds[-1]==0) {
#ifdef CB_HAS_RAW_MEMORY
        /* Before the values go: an array image writes them to its bytes. */
        cb_raw_forget(array->items);
#endif${descriptorForget}${bindingForget}
        for(i=0;i<array->count;i++)if(array->items[i].defined)cb_release(array->items[i].value);
        free(array->items);free(array->bounds-1);
    }
#else
#ifdef CB_HAS_RAW_MEMORY
    cb_raw_forget(array->items);
#endif${descriptorForget}
    for(i=0;i<array->count;i++)if(array->items[i].defined)cb_release(array->items[i].value);
    free(array->items);free(array->bounds);
#endif
    array->items=NULL;array->bounds=NULL;array->count=array->dimensions=0;
}
static int32_t cb_dimension_bound(cb_value value) {
    if(value.string){cb_release(value);cb_fail_literal("type mismatch: number required");}
    int32_t bound=cb_as_int32(value);cb_release(value);
    if(bound<0)cb_fail("Bad DIM statement");
    return bound;
}
static void cb_dimension(cb_array *array,int kind,size_t dimensions,const int32_t *bounds) {
    size_t i,count=1;
    if(!dimensions||dimensions>32)cb_fail("bad array dimensions");
    /* Repeating exactly the same DIM retains the original values. BBCSDL
     * evaluates every bound before checking an existing array's shape. */
    if(array->dimensions) {
        if(dimensions!=array->dimensions||kind!=array->kind)cb_fail("Bad DIM statement");
        for(i=0;i<dimensions;i++)
            if(bounds[i]<0||(uint64_t)bounds[i]+1!=array->bounds[i])cb_fail("Bad DIM statement");
        return;
    }
#ifdef CB_ARRAY_REFERENCES
    array->bounds=cb_allocate((dimensions+1)*sizeof(size_t));
    *array->bounds++=1;
#else
    array->bounds=cb_allocate(dimensions*sizeof(size_t));
#endif
    for(i=0;i<dimensions;i++) {
        int32_t b=bounds[i];size_t extent;
        if(b<0||b>INT32_MAX-1||(uint64_t)b>SIZE_MAX-1)cb_fail("bad array bound");
        extent=(size_t)b+1;
        if(extent>SIZE_MAX/count)cb_fail("array too large");
        array->bounds[i]=extent;count*=extent;
    }
    if(count>SIZE_MAX/sizeof(cb_var))cb_fail("array too large");
    array->items=cb_allocate(count*sizeof(cb_var));array->count=count;array->dimensions=dimensions;array->kind=kind;
    for(i=0;i<count;i++){array->items[i].kind=kind;array->items[i].defined=1;array->items[i].value=cb_zero(kind);}
}
static cb_array cb_array_snapshot(const cb_array *array) {
    if(!array->dimensions)cb_fail("array not dimensioned");
#ifdef CB_HAS_RAW_MEMORY
    if(cb_raw_pending)cb_raw_pending_array(array);
#endif
    return *array;
}
#ifdef CB_ARRAY_REFERENCES
static cb_array cb_copy_array(const cb_array *array) {
    if(array->dimensions) {
        if(array->bounds[-1]==SIZE_MAX)cb_fail("too many array references");
        array->bounds[-1]++;
    }
    return *array;
}
static cb_array cb_array_argument(const cb_array *array) {
    /* Named but undimensioned arrays may be passed. A negative kind marks a
     * present null binding (-2) or LOCAL marker (-1), independently of shape. */
    if(!array->dimensions && array->kind>=0)cb_fail_literal("no such variable");
    return cb_copy_array(array);
}
static void cb_bind_array(cb_array *array,cb_array argument) {
    cb_free_array(array);
    *array=argument;
}
#ifdef CB_RETURN_ARRAY_PARAMETERS
static cb_array cb_return_array_argument(cb_array *array) {
    /* RETURN may create a null caller binding, but cannot export a bare LOCAL
     * marker. A dimensioned LOCAL allocation is an ordinary owned descriptor. */
    if(!array->dimensions && array->kind==-1)cb_fail("Bad use of array");
    if(!array->dimensions && array->kind>=0)array->kind=-2;
    return cb_copy_array(array);
}
#endif
#endif
static cb_value cb_array_dimension(const cb_array *array,cb_value value) {
    /* DIM converts through the expression integer before retaining its low
     * 32 bits. This intentionally differs from checked assignment to %. */
    if(value.string){cb_release(value);cb_fail_literal("type mismatch: number required");}
    uint32_t dimension=(uint32_t)(uint64_t)cb_as_int64(value);
    cb_release(value);
    if(!dimension||dimension>array->dimensions)cb_fail("array dimension out of range");
    return cb_integer_value((int64_t)(array->bounds[dimension-1]-1));
}
static cb_var *cb_array_initializers(const cb_array *array,uint64_t supplied) {
    size_t i,count=supplied<array->count?supplied:array->count;
    cb_var *values;
    if(count>SIZE_MAX/sizeof(cb_var))cb_fail("array initializer too large");
    values=cb_allocate(count*sizeof(cb_var));
    for(i=0;i<count;i++) {
        values[i].kind=array->kind;values[i].defined=0;
        values[i].value=cb_integer_value(0);
    }
    return values;
}
static void cb_initialize_array(cb_array *array,cb_var *values,uint64_t supplied) {
    size_t i,count=supplied<array->count?supplied:array->count;
    /* All in-capacity expressions and conversions finish before any writes.
     * A single scalar is evaluated once and copied to every element. */
    for(i=0;i<(supplied==1?array->count:count);i++)
        cb_set(&array->items[i],cb_get(&values[supplied==1?0:i]));
    for(i=0;i<count;i++)if(values[i].defined)cb_release(values[i].value);
    free(values);
}
static void cb_index_dimension(const cb_array *array,size_t dimension) {
    if(dimension>=array->dimensions)cb_fail("Missing )");
}
static size_t cb_index(const cb_array *array,size_t dimension,size_t index,cb_value value) {
    if(value.string){cb_release(value);cb_fail_literal("type mismatch: number required");}
    int32_t n=cb_as_int32(value);cb_release(value);
    cb_index_dimension(array,dimension);
    if(n<0||(uint64_t)n>=array->bounds[dimension])cb_fail("array subscript out of range");
    return index*array->bounds[dimension]+(size_t)n;
}
static cb_var *cb_element(const cb_array *array,size_t dimensions,size_t index) {
    if(dimensions<array->dimensions)cb_fail("Missing ,");
    if(dimensions>array->dimensions)cb_fail("Missing )");
    return &array->items[index];
}
/* LOCAL DATA (bbexec.c LDCHK): the DATA position is restored on return. */
static void cb_local_size(cb_scope_record **scope,size_t *position) {
    cb_scope_record *record=cb_allocate(sizeof *record);
    record->array=7;record->address=position;record->saved.vector.count=*position;
    record->next=*scope;*scope=record;
}
static void cb_local(cb_scope_record **scope,cb_var *variable) {
    cb_scope_record *record;
#ifdef CB_HAS_RAW_MEMORY
    if(cb_raw_pending)cb_raw_pending_var(variable,0);
#endif
    /* LOCAL creates a missing name before saving it, so returning restores
     * a present zero (or empty string), not a never-seen binding. */
    cb_ensure(variable);
    record=cb_allocate(sizeof *record);
    record->array=0;record->address=variable;record->saved.scalar=*variable;record->next=*scope;*scope=record;
    variable->value=cb_zero(variable->kind);variable->defined=1;
}
static void cb_capture(cb_scope_record **scope,cb_var *variable){
    cb_scope_record *record;
#ifdef CB_HAS_RAW_MEMORY
    if(cb_raw_pending)cb_raw_pending_var(variable,0);
#endif
    /* Formal discovery creates a missing scalar before any actual is
     * evaluated; the restored binding is then a present zero or "". */
    cb_ensure(variable);
    record=cb_allocate(sizeof *record);record->array=0;record->address=variable;record->saved.scalar=*variable;
    record->saved.scalar.value=cb_copy(variable->value);
    record->next=*scope;*scope=record;
}
#ifdef CB_ARRAY_REFERENCES
static void cb_capture_array(cb_scope_record **scope,cb_array *array) {
    cb_scope_record *record=cb_allocate(sizeof *record);
    /* Formal discovery creates the name before any actual is evaluated, and
     * leaves that name present after the previous null binding is restored. */
    if(!array->dimensions && array->kind>=0)array->kind=-2;
    record->array=1;record->address=array;record->saved.vector=cb_copy_array(array);
    record->next=*scope;*scope=record;
}
#endif
static void cb_local_array(cb_scope_record **scope,cb_array *array) {
    cb_scope_record *record=cb_allocate(sizeof *record);
    /* LOCAL creates a present null name even when no shared-array references
     * are needed. Returning restores that name, not a never-seen binding. */
    if(!array->dimensions && array->kind>=0)array->kind=-2;
    record->array=1;record->address=array;record->saved.vector=*array;record->next=*scope;*scope=record;
    memset(array,0,sizeof *array);
    /* Mark a present but undimensioned LOCAL binding without another field.
     * Unseen globals stay zero; DIM replaces the marker with the real kind. */
    array->kind=-1;
}
static void cb_dimension_scoped(cb_scope_record **scope,cb_array *array,int kind,size_t dimensions,const int32_t *bounds) {
    /* A LOCAL marker is allocated in the frame executing DIM, which may be a
     * nested FN/PROC rather than the frame that declared LOCAL. Restore that
     * marker when the allocating frame returns; a same-shape DIM adds no frame. */
    if(!array->dimensions && array->kind==-1)cb_local_array(scope,array);
    cb_dimension(array,kind,dimensions,bounds);
}
#ifdef CB_PRIVATE_BINDINGS
static void cb_private_record(cb_scope_record **scope,cb_private_site *site,int kind) {
    cb_scope_record *record=cb_allocate(sizeof *record);
    record->array=kind;record->address=site;record->next=*scope;*scope=record;
}
static void cb_private_enter(cb_scope_record **scope,cb_private_site *site) {
    size_t i;
    cb_scope_record *record;
    /* A declaration owns one persistent state and one reentry guard. Nested
     * calls that reach the same declaration keep the currently visible names. */
    if(site->active)return;
    site->active=1;
    cb_private_record(scope,site,3);
    /* Capture every caller binding before assigning any private value, so
     * duplicate names retain the same entry state as a staged argument list. */
    for(i=0;i<site->count;i++) {
        cb_private_slot *slot=&site->slots[i];
#ifdef CB_HAS_STRUCTS
        if(slot->array==2){cb_capture_struct(scope,slot->address);continue;}
#endif
        if(slot->array)cb_capture_array(scope,slot->address);
        else {
            cb_ensure(slot->address);cb_ensure(&slot->value.scalar);
            cb_capture(scope,slot->address);
        }
    }
    /* Entry first stages caller strings in reverse declaration order, before
     * installing any cached PRIVATE values. A repeated nonempty string has
     * already lost its entry binding when its earlier occurrence is reached.
     * Empty strings remain valid duplicates, as do numeric/array bindings.
     * Walk the captures just made so a failure preserves the exact partial
     * string state and lets ordinary error-scope cleanup release the saves. */
    record=*scope;
    for(i=site->count;i>0;i--,record=record->next) {
        cb_private_slot *slot=&site->slots[i-1];
        if(!slot->array && ((cb_var *)slot->address)->kind==2) {
            cb_var *variable=slot->address;
            cb_string *saved=record->saved.scalar.value.text;
            if(saved->length && saved!=variable->value.text)cb_fail("Incorrect arguments");
            cb_set(variable,cb_zero(2));
        }
    }
    for(i=site->count;i>0;i--) {
        cb_private_slot *slot=&site->slots[i-1];
#ifdef CB_HAS_STRUCTS
        if(slot->array==2){cb_struct_bind(slot->address,slot->value.structure);continue;}
#endif
        if(slot->array)cb_bind_array(slot->address,cb_copy_array(&slot->value.vector));
        else cb_set(slot->address,cb_get(&slot->value.scalar));
    }
    /* This record sits above the saved caller bindings. Later LOCAL records
     * restore first, then all PRIVATE results are staged before copyback. */
    cb_private_record(scope,site,2);
}
static void cb_private_save(cb_private_site *site) {
    size_t i;
    cb_private_value *values;
    if(site->count>SIZE_MAX/sizeof *values)cb_fail("too many PRIVATE bindings");
    values=cb_allocate(site->count*sizeof *values);
    for(i=0;i<site->count;i++) {
        cb_private_slot *slot=&site->slots[i];
#ifdef CB_HAS_STRUCTS
        if(slot->array==2){values[i].structure=cb_struct_retain(((cb_struct_var *)slot->address)->ptr);continue;}
#endif
        if(slot->array)values[i].vector=cb_copy_array(slot->address);
        else values[i].scalar.value=cb_get(slot->address);
    }
    for(i=site->count;i>0;i--) {
        cb_private_slot *slot=&site->slots[i-1];
#ifdef CB_HAS_STRUCTS
        if(slot->array==2){cb_struct_release(slot->value.structure);slot->value.structure=values[i-1].structure;continue;}
#endif
        if(slot->array)cb_bind_array(&slot->value.vector,values[i-1].vector);
        else cb_set(&slot->value.scalar,values[i-1].scalar.value);
    }
    free(values);
}
static int cb_private_restore(cb_scope_record *record) {
    if(record->array==2){cb_private_save(record->address);return 1;}
    if(record->array==3){((cb_private_site *)record->address)->active=0;return 1;}
    return 0;
}
#endif
#if defined(CB_RETURN_PARAMETERS) || defined(CB_HAS_ERROR_TRAPPING) || defined(CB_HAS_GOSUB)
static void cb_restore_to(cb_scope_record **scope,cb_scope_record *end) {
    while(*scope!=end){cb_scope_record *r=*scope;*scope=r->next;${restoreWebVdu}${restoreAccumulator}${restoreWebMetric}
        if(!r->address){free(r);continue;}
#ifdef CB_HAS_RAW_MEMORY
        if(r->array==6){cb_raw_restore_record(r->address);free(r);continue;}
        if(!r->array && cb_raw_pending)cb_raw_pending_var(r->address,1);
#endif
        if(r->array==7){*(size_t *)r->address=r->saved.vector.count;free(r);continue;}
#ifdef CB_PRIVATE_BINDINGS
        if(cb_private_restore(r)){free(r);continue;}
#endif
#ifdef CB_HAS_STRUCTS
        if(r->array==4){cb_struct_var *sv=r->address;cb_struct_release(sv->ptr);*sv=r->saved.structure;free(r);continue;}
        if(r->array==5){cb_struct_array_var *sav=r->address;cb_struct_array_release(sav->ptr);*sav=r->saved.struct_array;free(r);continue;}
#endif
        if(r->array){cb_array *a=r->address;cb_free_array(a);*a=r->saved.vector;}
        else{cb_var *v=r->address;if(v->defined)cb_release(v->value);*v=r->saved.scalar;}
        free(r);
    }
}
static void cb_restore(cb_scope_record **scope){cb_restore_to(scope,NULL);}
#ifdef CB_RETURN_PARAMETERS
static void cb_preserve_return_target(cb_scope_record *scope,cb_var *target) {
    /* A formal may also be a caller destination. Its old snapshot must not
     * overwrite copyback, but later body LOCAL records still restore normally. */
    for(;scope;scope=scope->next)if(!scope->array&&scope->address==target) {
        if(scope->saved.scalar.defined)cb_release(scope->saved.scalar.value);
        scope->address=NULL;
    }
}
#ifdef CB_RETURN_ARRAY_PARAMETERS
static void cb_preserve_return_array_target(cb_scope_record *scope,cb_array *target) {
    for(;scope;scope=scope->next)if(scope->array==1&&scope->address==target) {
        cb_free_array(&scope->saved.vector);
        scope->address=NULL;
    }
}
#endif
#endif
#else
/* Keep the established restore path unchanged for programs without RETURN
 * parameters, including firmware with a small remaining flash budget. */
static void cb_restore(cb_scope_record **scope) {
    while(*scope){cb_scope_record *r=*scope;*scope=r->next;${restoreWebVdu}${restoreAccumulator}${restoreWebMetric}
#ifdef CB_HAS_RAW_MEMORY
        if(r->array==6){cb_raw_restore_record(r->address);free(r);continue;}
        if(!r->array && cb_raw_pending)cb_raw_pending_var(r->address,1);
#endif
        if(r->array==7){*(size_t *)r->address=r->saved.vector.count;free(r);continue;}
#ifdef CB_PRIVATE_BINDINGS
        if(cb_private_restore(r)){free(r);continue;}
#endif
#ifdef CB_HAS_STRUCTS
        if(r->array==4){cb_struct_var *sv=r->address;cb_struct_release(sv->ptr);*sv=r->saved.structure;free(r);continue;}
        if(r->array==5){cb_struct_array_var *sav=r->address;cb_struct_array_release(sav->ptr);*sav=r->saved.struct_array;free(r);continue;}
#endif
        if(r->array){cb_array *a=r->address;cb_free_array(a);*a=r->saved.vector;}
        else{cb_var *v=r->address;if(v->defined)cb_release(v->value);*v=r->saved.scalar;}
        free(r);
    }
}
#endif
static int cb_compare(cb_value a,cb_value b) {
    if(a.string!=b.string)cb_fail_literal("type mismatch in comparison");
    if(a.string){size_t length=a.text->length<b.text->length?a.text->length:b.text->length;int n=memcmp(a.text->data,b.text->data,length);
        if(n)return n;return (a.text->length>b.text->length)-(a.text->length<b.text->length);}
    if(a.integer&&b.integer)return(a.whole>b.whole)-(a.whole<b.whole);
    return (a.number>b.number)-(a.number<b.number);
}
static int cb_equal(cb_value a,cb_value b){return cb_compare(a,b)==0;}
static int cb_truth(cb_value value){
    int yes;
    /* A condition owns its value even when conversion raises a trapped
     * error. Release a string before longjmp and retain BBC's error 6. */
    if(value.string){cb_release(value);cb_fail_literal("type mismatch: number required");}
    yes=cb_as_int64(value)!=0;cb_release(value);return yes;
}
static cb_value cb_unary(const char *operation,cb_value value) {
    /* Unary evaluation consumes its input. The numeric inspectors also serve
     * borrowed/staged values, so rejected ownership must end here instead. */
    if(value.string){cb_release(value);cb_fail_literal("type mismatch: number required");}
    long double n=cb_number(value);
    if(!strcmp(operation,"NOT")){int64_t i=cb_as_int64(value);cb_release(value);return cb_integer_value(~i);}
    if(value.integer){int64_t i=value.whole;cb_release(value);if(!strcmp(operation,"+")||i==0)return cb_integer_value(i);if(i!=INT64_MIN)return cb_integer_value(-i);}
    else cb_release(value);
    if(isinf(n)) {
        if(!strcmp(operation,"+"))return value;
#ifdef CB_REAL_BINARY64
        return cb_real_value(-n);
#else
        /* The x87 reference mistakes negative infinity for a string
         * descriptor. Refuse that value at the numeric boundary. */
        cb_fail_literal("number too big");
#endif
    }
    if(!strcmp(operation,"-"))n=-n;
    return cb_number_value(n);
}
static int cb_integer_math(char op,int64_t a,int64_t b,int64_t *result) {
    if(op=='+'){if((b>0&&a>INT64_MAX-b)||(b<0&&a<INT64_MIN-b))return 0;*result=a+b;return 1;}
    if(op=='-'){if((b<0&&a>INT64_MAX+b)||(b>0&&a<INT64_MIN+b))return 0;*result=a-b;return 1;}
    if(op=='*'){
        if(!a||!b){*result=0;return 1;}
        if(a==-1){if(b==INT64_MIN)return 0;*result=-b;return 1;}
        if(b==-1){if(a==INT64_MIN)return 0;*result=-a;return 1;}
        if(a>0?(b>0?a>INT64_MAX/b:b<INT64_MIN/a):(b>0?a<INT64_MIN/b:a<INT64_MAX/b))return 0;
        *result=a*b;return 1;
    }
    return 0;
}
static cb_value cb_multiply(cb_value a,cb_value b) {
    long double x=cb_number(a),y=cb_number(b);int64_t integral;
    /* BBC multiplication returns a zero operand before floating promotion.
     * Binary64 negative zero has a nonzero payload; extended zero does not. */
#ifdef CB_REAL_BINARY64
    if(x==0&&!signbit(x)){cb_release(b);return a;}
    if(y==0&&!signbit(y)){cb_release(a);return b;}
#else
    if(x==0){cb_release(b);return a;}
    if(y==0){cb_release(a);return b;}
#endif
    if(a.integer&&b.integer&&cb_integer_math('*',a.whole,b.whole,&integral)) {
        cb_release(a);cb_release(b);return cb_integer_value(integral);
    }
    if(isinf(x)||isinf(y))cb_fail_literal("number too big");
    cb_release(a);cb_release(b);return cb_arithmetic_value(x*y);
}
#ifdef CB_NATIVE_ARMV7
/* ARM register shifts read the low byte of their count. These helpers make
 * the qualified native interpreter's negative-count behavior explicit. */
static uint32_t cb_arm_lsl(uint32_t value,uint32_t count){count&=255u;return count<32?value<<count:0;}
static uint32_t cb_arm_lsr(uint32_t value,uint32_t count){count&=255u;return count<32?value>>count:0;}
static uint32_t cb_arm_asr(uint32_t value,uint32_t count){
    count&=255u;
    if(!count)return value;
    if(count>=32)return value&UINT32_C(0x80000000)?UINT32_MAX:0;
    return(value>>count)|(value&UINT32_C(0x80000000)?UINT32_MAX<<(32-count):0);
}
#endif
static cb_value cb_binary(const char *operation,cb_value a,cb_value b) {
    cb_value result;long double x,y,n=0;int comparison;
    if(!strcmp(operation,"+")&&a.string&&b.string) {
        size_t length=a.text->length+b.text->length;
        /* The character sum may fit size_t while the allocation header and
         * trailing NUL do not, particularly with AVR's 16-bit size_t. */
        if(length<a.text->length||length>SIZE_MAX-sizeof(cb_string)-1)cb_fail_literal("string too long");
        result=cb_string_value((const unsigned char *)"",0);
        free(result.text);result.text=cb_allocate(sizeof(cb_string)+length+1);
        result.text->references=1;result.text->length=length;${resetStringView('result.text')}
        memcpy(result.text->data,a.text->data,a.text->length);memcpy(result.text->data+a.text->length,b.text->data,b.text->length);result.text->data[length]=0;
        cb_release(a);cb_release(b);return result;
    }
    if(!strcmp(operation,"=")||!strcmp(operation,"<>")||!strcmp(operation,"<")||!strcmp(operation,">")||!strcmp(operation,"<=")||!strcmp(operation,">=")) {
        comparison=cb_compare(a,b);
        if(!strcmp(operation,"="))n=comparison==0;
        if(!strcmp(operation,"<>"))n=comparison!=0;
        if(!strcmp(operation,"<"))n=comparison<0;
        if(!strcmp(operation,">"))n=comparison>0;
        if(!strcmp(operation,"<="))n=comparison<=0;
        if(!strcmp(operation,">="))n=comparison>=0;
        cb_release(a);cb_release(b);return cb_integer_value((int64_t)-n);
    }
    x=cb_number(a);y=cb_number(b);
    if(!strcmp(operation,"*"))return cb_multiply(a,b);
    if(a.integer&&b.integer&&strlen(operation)==1&&strchr("+-",operation[0])){int64_t integral;if(cb_integer_math(operation[0],a.whole,b.whole,&integral)){cb_release(a);cb_release(b);return cb_integer_value(integral);}}
    if(!strcmp(operation,"+"))n=x+y;
    else if(!strcmp(operation,"-"))n=x-y;
    else if(!strcmp(operation,"/")){if(y==0)cb_fail_literal("division by zero");n=x/y;}
#if !defined(__AVR__) || defined(CB_PROGRAM_USES_POWER)
    /* Avoid linking the general power routine on small AVR images when
     * the source emits no scalar or whole-array exponentiation. */
    else if(!strcmp(operation,"^")) {
        if(b.integer&&b.whole>=INT32_MIN&&b.whole<=INT32_MAX) {
            uint32_t exponent=(uint32_t)(b.whole<0?-b.whole:b.whole),bit=1;
            result=cb_integer_value(1);
            if(b.whole<0) {
                if(x==0)cb_fail_literal("division by zero");
                cb_release(a);a=cb_arithmetic_value(1/x);
            }
            /* Scan exponent bits from most significant to least significant.
             * Each operation retains integer tags until actual overflow. */
            if(exponent) {
                while(bit<=exponent/2)bit<<=1;
                for(;bit;bit>>=1) {
                    result=cb_multiply(result,cb_copy(result));
                    if(exponent&bit)result=cb_multiply(result,cb_copy(a));
                }
            }
            cb_release(a);cb_release(b);return result;
        }
        n=powl(x,y);
    }
#endif
    else if(!strcmp(operation,"DIV")||!strcmp(operation,"MOD")) {
        int64_t ix=cb_as_int64(a),iy=cb_as_int64(b),answer;
        if(!iy)cb_fail_literal("division by zero");
        if(ix==INT64_MIN&&iy==-1)answer=operation[0]=='D'?INT64_MIN:0;
        else answer=operation[0]=='D'?ix/iy:ix%iy;
        cb_release(a);cb_release(b);return cb_integer_value(answer);
    }
    else if(!strcmp(operation,"AND")||!strcmp(operation,"OR")||!strcmp(operation,"EOR")){int64_t ix=cb_as_int64(a),iy=cb_as_int64(b),answer=operation[0]=='A'?(ix&iy):operation[0]=='O'?(ix|iy):(ix^iy);cb_release(a);cb_release(b);return cb_integer_value(answer);}
    else if(!strcmp(operation,"<<")||!strcmp(operation,">>")||!strcmp(operation,">>>")) {
        int64_t ix=cb_as_int64(a),shift=cb_as_int64(b),answer;
        uint64_t bits=(uint64_t)ix;
        unsigned int amount=(unsigned int)((uint64_t)shift&63u);
#ifdef CB_NATIVE_ARMV7
        if(shift<0) {
            uint32_t count=(uint32_t)(uint64_t)shift,lo=(uint32_t)bits,hi=(uint32_t)(bits>>32);
            if(operation[0]=='<') {
                lo=cb_arm_lsl(lo,count);
                answer=lo<=INT32_MAX?(int64_t)lo:(int64_t)lo-INT64_C(4294967296);
            } else if(operation[2]=='>')answer=cb_arm_lsr(lo,count);
            else {
                lo=cb_arm_lsr(lo,count)|cb_arm_lsl(hi,32u-count);
                if(!((count-32u)&UINT32_C(0x80000000)))lo|=cb_arm_asr(hi,count-32u);
                hi=cb_arm_asr(hi,count);
                bits=((uint64_t)hi<<32)|lo;
                answer=bits<=INT64_MAX?(int64_t)bits:-INT64_C(1)-(int64_t)(UINT64_MAX-bits);
            }
            cb_release(a);cb_release(b);return cb_integer_value(answer);
        }
#endif
        if(operation[0]=='<') {
            uint32_t low=shift>63?0:(uint32_t)(bits<<amount);
            answer=low<=INT32_MAX?(int64_t)low:(int64_t)low-INT64_C(4294967296);
        } else {
            if(operation[2]=='>') {
                if(shift>63)bits=0;
                else {if(shift!=0)bits&=UINT32_MAX;bits>>=amount;}
            } else {
                if(shift>63)amount=63;
                if(amount){bits>>=amount;if(ix<0)bits|=UINT64_MAX<<(64-amount);}
            }
            answer=bits<=INT64_MAX?(int64_t)bits:-INT64_C(1)-(int64_t)(UINT64_MAX-bits);
        }
        cb_release(a);cb_release(b);return cb_integer_value(answer);
    }
    else cb_fail_literal("unknown generated operator");
    if(!isfinite(n)&&(isinf(x)||isinf(y))) {
        if(operation[0]=='/')cb_fail_literal("division by zero");
        if(operation[0]=='^')cb_fail_literal("Logarithm range");
        cb_fail_literal("number too big");
    }
    cb_release(a);cb_release(b);return cb_arithmetic_value(n);
}
static cb_value cb_array_sum(const cb_array *array,int lengths) {
    cb_value result;size_t i;
    if(array->kind==2) {
        uint64_t length=0;size_t offset=0;cb_string *text;
        /* BBC's string-reduction length is a signed32 quantity. Reject its
         * overflow explicitly instead of reproducing undefined signed C
         * overflow or allocating with a wrapped concatenation length. */
        for(i=0;i<array->count;i++) {
            ${descriptorMeasure || 'text=cb_text(array->items[i].value);'}
            if(${descriptorLength}>INT32_MAX||length>(uint64_t)INT32_MAX-${descriptorLength})
                cb_fail("array string reduction exceeds signed32 length");
            length+=${descriptorLength};
        }
        if(lengths)return cb_integer_value((int64_t)length);
        if(length>SIZE_MAX-sizeof(cb_string)-1)cb_fail_literal("string too long");
        result.string=1;result.number=0;result.integer=0;result.whole=0;
        result.text=cb_allocate(sizeof(cb_string)+(size_t)length+1);
        result.text->references=1;result.text->length=(size_t)length;${resetStringView('result.text')}
        for(i=0;i<array->count;i++) {
            text=cb_text(array->items[i].value);${descriptorMeasure ? '\n            ' + descriptorMeasure : ''}
            if(${descriptorLength})memcpy(result.text->data+offset,text->data,${descriptorLength});
            offset+=${descriptorLength};
        }
        result.text->data[offset]=0;return result;
    }
    if(lengths)cb_fail("type mismatch: SUMLEN requires a string array");
    result=cb_integer_value(0);
    /* Each addition applies the arithmetic profile's result normalization. */
    for(i=0;i<array->count;i++)result=cb_binary("+",result,cb_get(&array->items[i]));
    return result;
}
static cb_value cb_array_norm(const cb_array *array) {
    cb_value total=cb_integer_value(0);size_t i;long double number;
    if(array->kind==2)cb_fail("type mismatch: MOD requires a numeric array");
    for(i=0;i<array->count;i++) {
        cb_value value=cb_get(&array->items[i]);
        total=cb_binary("+",total,cb_binary("*",value,cb_copy(value)));
    }
    number=sqrtl(cb_number(total));cb_release(total);
    return cb_number_value(number);
}
static cb_var *cb_array_expression_start(const cb_array *array) {
    size_t i;cb_var *values;
    if(!array->dimensions)cb_fail("array not dimensioned");
    values=cb_array_initializers(array,array->count);
    for(i=0;i<array->count;i++)cb_ensure(&values[i]);
    return values;
}
static void cb_array_expression_modify(cb_var *destination,cb_value value,const char *operation) {
    if(strcmp(operation,"="))value=cb_binary(operation,cb_get(destination),value);
    cb_set(destination,value);
}
static void cb_array_expression_scalar(const cb_array *array,cb_var *values,cb_value value,const char *operation,int first_only) {
    size_t i,count=first_only?1:array->count;
    for(i=0;i<count;i++)cb_array_expression_modify(&values[i],cb_copy(value),operation);
    cb_release(value);
}
static void cb_array_expression_array(const cb_array *array,cb_var *values,const cb_array *rhs,const char *operation) {
    size_t i;
    if(array->count!=rhs->count||(array->kind==2)!=(rhs->kind==2))cb_fail("type mismatch in array expression");
    for(i=0;i<array->count;i++)cb_array_expression_modify(&values[i],cb_get(&rhs->items[i]),operation);
}
static void cb_array_expression_dot(const cb_array *dst,cb_var *values,const cb_array *lhs,const cb_array *rhs) {
    size_t ra,ca,rb,cb,i,j,k;
    if(lhs->kind==2||rhs->kind==2||dst->kind==2||lhs->kind!=rhs->kind)
        cb_fail("type mismatch in matrix dot product");
    if((lhs->dimensions!=1&&lhs->dimensions!=2)||(rhs->dimensions!=1&&rhs->dimensions!=2))
        cb_fail("type mismatch in matrix dot product");
    ra=lhs->dimensions==2?lhs->bounds[0]:1;
    ca=lhs->dimensions==2?lhs->bounds[1]:lhs->bounds[0];
    rb=rhs->bounds[0];
    cb=rhs->dimensions==2?rhs->bounds[1]:1;
    /* Destination storage may have a different rank, shape or numeric type.
     * Its element count must match; cb_set converts each completed sum. */
    if(ca!=rb||ra>SIZE_MAX/cb||dst->count!=ra*cb)cb_fail("type mismatch in matrix dot product");
    for(i=0;i<ra;i++)for(j=0;j<cb;j++) {
        cb_value acc=cb_integer_value(0);
        for(k=0;k<ca;k++)
            acc=cb_binary("+",acc,cb_binary("*",cb_get(&lhs->items[i*ca+k]),cb_get(&rhs->items[k*cb+j])));
        cb_set(&values[i*cb+j],acc);
    }
}
static void cb_array_expression_finish(cb_array *array,cb_var *values,uint64_t supplied,const char *operation) {
    size_t i,count=supplied<array->count?supplied:array->count;
    for(i=0;i<count;i++)cb_array_expression_modify(&array->items[i],cb_get(&values[i]),operation);
    for(i=0;i<array->count;i++)cb_release(values[i].value);
    free(values);
}
#ifdef CB_HAS_GOSUB
typedef struct { size_t label; cb_scope_record *scope; } cb_gosub_entry;
typedef struct { cb_gosub_entry *items; size_t depth, capacity; } cb_gosub_stack;
#ifdef CB_HAS_ERROR_TRAPPING
static struct cb_err_frame *cb_gosub_handler_record(cb_gosub_stack *stack);
static void cb_gosub_restore_handlers(cb_gosub_stack *stack);
#endif
static void cb_gosub_push(cb_gosub_stack *stack,size_t id,cb_scope_record *scope) {
    if(stack->depth==stack->capacity) {
        cb_gosub_entry *p;
        size_t next=stack->capacity?stack->capacity*2:16;
        if(next<stack->capacity || next>SIZE_MAX/sizeof *p)cb_fail_literal("out of memory");
        p=realloc(stack->items,next*sizeof *p);
        if(!p)cb_fail_literal("out of memory");
        stack->items=p;stack->capacity=next;
    }
    stack->items[stack->depth++]=(cb_gosub_entry){id,scope};
}
static void cb_gosub_check_local(cb_gosub_stack *stack,cb_scope_record *scope) {
    if(!stack->depth || scope!=stack->items[stack->depth-1].scope)return;
#ifdef CB_HAS_ERROR_TRAPPING
    if(cb_gosub_handler_record(stack))return;
#endif
    cb_fail("Not in a FN or PROC");
}
static size_t cb_gosub_pop(cb_gosub_stack *stack,cb_scope_record **scope) {
    cb_gosub_entry entry;
    if(!stack->depth)cb_fail("Not in a subroutine");
    entry=stack->items[stack->depth-1];
    if(scope)cb_restore_to(scope,entry.scope);
#ifdef CB_HAS_ERROR_TRAPPING
    cb_gosub_restore_handlers(stack);
#endif
    stack->depth--;
    return entry.label;
}
static void cb_gosub_free(cb_gosub_stack *stack) {
    free(stack->items);stack->items=NULL;stack->depth=stack->capacity=0;
}
#endif
#ifdef CB_HAS_STRUCTS
typedef struct {
    const char *name;
    int kind; /* 0=scalar, 1=array, 2=substruct */
    int prototype;
    cb_var scalar;
    cb_array array;
    cb_struct *sub;
} cb_struct_field;
struct cb_struct {
    size_t references;
    size_t format_identity;
    size_t count;
    cb_struct_field *fields;
    /* Member data offsets when they are not sequential (only @vdu{}'s
     * format, src/compiler/vdu-variables.mjs); NULL otherwise. */
    const size_t *offsets;
    /* A struct view (raw-memory.mjs): its data is raw memory at data. */
    int bound;
    int64_t data;${webVduSnapshots ? '\n    int web_vdu_format;\n    int32_t web_vdu_ticket;' : ''}
};
struct cb_struct_array {
    size_t references;
    int prototype;
    size_t dimensions, count;
    size_t *bounds;
    cb_struct **items;
};
static cb_struct *cb_struct_retain(cb_struct *s) {
    if (s) ++s->references;
    return s;
}
static void cb_struct_release(cb_struct *s) {
    size_t i;
    if (!s || --s->references) return;
${webVduSnapshots ? '    const int32_t vdu_ticket = s->web_vdu_ticket;\n' : ''}#ifdef CB_STRUCT_VIEWS
    if (s->bound) cb_view_forget(s);
#endif
    for (i = 0; i < s->count; i++) {
        if (s->fields[i].kind == 0) {
            if (s->fields[i].scalar.defined) cb_release(s->fields[i].scalar.value);
        } else if (s->fields[i].kind == 1) {
            cb_free_array(&s->fields[i].array);
        } else if (s->fields[i].kind == 2) {
            cb_struct_release(s->fields[i].sub);
        }
    }
    free(s->fields);
    free(s);${webVduSnapshots ? '\n    if (vdu_ticket) cb_release_web_vdu_snapshot(vdu_ticket);' : ''}
}
static void cb_struct_bind(cb_struct_var *slot, cb_struct *s) {
    cb_struct *retained = cb_struct_retain(s);
    cb_struct_release(slot->ptr);
    slot->ptr = retained;
    slot->local_null = 0;
}
static void cb_capture_struct(cb_scope_record **scope, cb_struct_var *slot) {
    cb_scope_record *record = cb_allocate(sizeof *record);
    record->array = 4; record->address = slot; record->saved.structure = *slot;
    cb_struct_retain(slot->ptr);
    record->next = *scope; *scope = record;
}
static void cb_preserve_return_struct(cb_scope_record *scope, cb_struct_var *target) {
    for (; scope; scope = scope->next) if (scope->array == 4 && scope->address == target) {
        cb_struct_release(scope->saved.structure.ptr);
        scope->address = NULL;
    }
}
static void cb_local_struct(cb_scope_record **scope, cb_struct_var *slot) {
    cb_scope_record *record = cb_allocate(sizeof *record);
    record->array = 4; record->address = slot; record->saved.structure = *slot;
    record->next = *scope; *scope = record;
    slot->ptr = NULL; slot->local_null = 1;
}
static cb_struct **cb_struct_resolve(cb_struct_var *slot, int prototype) {
    if (!slot->ptr && slot->local_null) {
        /* A LOCAL declaration is distinct from an absent global or a null
         * PRIVATE binding. A direct prototype has a stable Bad DIM identity,
         * but member traversal/value access crashes the native reference and reports a
         * different error in WASM. Refuse that unqualified operation without
         * allowing ON ERROR to turn it into an ordinary completed execution. */
        if (prototype) cb_fail("Bad DIM statement");
        fprintf(stderr, "BASIC line %lu: unsupported-structure-binding: undimensioned LOCAL structure; DIM it before use\n", cb_line);
        ${terminate}(1);
    }
    return &slot->ptr;
}
static size_t cb_struct_format_identity;
static int32_t cb_struct_dimension_bound(cb_value value) {
    int32_t bound;
    if (value.string) { cb_release(value); cb_fail_literal("type mismatch: number required"); }
    bound = cb_as_int32(value); cb_release(value);
    if (bound < 0) cb_fail("Bad DIM statement");
    return bound;
}
static cb_struct *cb_struct_new(size_t count) {
    cb_struct *s = cb_allocate(sizeof *s);
    if (cb_struct_format_identity == SIZE_MAX) cb_fail("too many structure formats");
    s->references = 1;
    s->format_identity = ++cb_struct_format_identity;
    s->count = count;
    s->offsets = NULL;
    s->bound = 0;
    s->data = 0;${webVduSnapshots ? '\n    s->web_vdu_format = 0;\n    s->web_vdu_ticket = 0;' : ''}
    s->fields = count ? cb_allocate(count * sizeof(cb_struct_field)) : NULL;
    if (count) memset(s->fields, 0, count * sizeof(cb_struct_field));
    return s;
}
static void cb_struct_init_scalar(cb_struct *s, size_t idx, const char *name, int var_kind) {
    s->fields[idx].name = name;
    s->fields[idx].kind = 0;
    s->fields[idx].scalar.kind = var_kind;
    s->fields[idx].scalar.defined = 1;
    s->fields[idx].scalar.value = cb_zero(var_kind);
}
static void cb_struct_init_array(cb_struct *s, size_t idx, const char *name, int var_kind, size_t dims, const int32_t *bounds) {
    s->fields[idx].name = name;
    s->fields[idx].kind = 1;
    memset(&s->fields[idx].array, 0, sizeof(cb_array));
    cb_dimension(&s->fields[idx].array, var_kind, dims, bounds);
}
static void cb_struct_init_sub(cb_struct *s, size_t idx, const char *name, cb_struct *sub, int prototype) {
    s->fields[idx].name = name;
    s->fields[idx].kind = 2;
    s->fields[idx].sub = sub;
    s->fields[idx].prototype = prototype;
}
static cb_struct *cb_struct_clone_zero(const cb_struct *proto) {
    size_t i, d;
    cb_struct *copy;
    if (!proto) cb_fail("type mismatch: unknown structure prototype");
    copy = cb_struct_new(proto->count);
    copy->format_identity = proto->format_identity;
    copy->offsets = proto->offsets;${webVduSnapshots ? '\n    copy->web_vdu_format = proto->web_vdu_format;' : ''}
    for (i = 0; i < proto->count; i++) {
        const cb_struct_field *f = &proto->fields[i];
        if (f->kind == 0) {
            cb_struct_init_scalar(copy, i, f->name, f->scalar.kind);
        } else if (f->kind == 1) {
            int32_t *bounds = cb_allocate(f->array.dimensions * sizeof(int32_t));
            for (d = 0; d < f->array.dimensions; d++) bounds[d] = (int32_t)(f->array.bounds[d] - 1);
            cb_struct_init_array(copy, i, f->name, f->array.kind, f->array.dimensions, bounds);
            free(bounds);
        } else {
            cb_struct_init_sub(copy, i, f->name, cb_struct_clone_zero(f->sub), f->prototype);
        }
    }
    return copy;
}
static int cb_struct_compatible(const cb_struct *a, const cb_struct *b) {
    size_t i, d;
    if (!a || !b || a->count != b->count) return 0;${webVduSnapshots ? '\n    if (a->web_vdu_format != b->web_vdu_format) return 0;' : ''}
    for (i = 0; i < a->count; i++) {
        const cb_struct_field *fa = &a->fields[i], *fb = &b->fields[i];
        if (fa->kind != fb->kind || strcmp(fa->name, fb->name)) return 0;
        if (fa->kind == 0 && fa->scalar.kind != fb->scalar.kind) return 0;
        if (fa->kind == 1) {
            if (fa->array.kind != fb->array.kind || fa->array.dimensions != fb->array.dimensions) return 0;
            for (d = 0; d < fa->array.dimensions; d++)
                if (fa->array.bounds[d] != fb->array.bounds[d]) return 0;
        }
        if (fa->kind == 2 && !cb_struct_compatible(fa->sub, fb->sub)) return 0;
    }
    return 1;
}
static int cb_struct_dim_compatible(const cb_struct *old, const cb_struct *candidate) {
    size_t i;
    if (!cb_struct_compatible(old, candidate)) return 0;
    for (i = 0; i < old->count; i++) {
        const cb_struct_field *a = &old->fields[i], *b = &candidate->fields[i];
        if (b->kind != 2) continue;
        /* A prototype names a shared format, independently of its values.
         * Inline nested formats also retain whether their metadata was stored
         * in the enclosing declaration or borrowed from another prototype. */
        if (b->prototype) {
            if (a->sub->format_identity != b->sub->format_identity) return 0;
        } else if (a->prototype || !cb_struct_dim_compatible(a->sub, b->sub)) return 0;
    }
    return 1;
}
static void cb_struct_dim(cb_struct_var *slot, cb_struct *candidate, int prototype) {
    if (slot->ptr) {
        if (prototype ? slot->ptr->format_identity != candidate->format_identity :
            !cb_struct_dim_compatible(slot->ptr, candidate)) cb_fail("Bad DIM statement");
        return;
    }
    cb_struct_bind(slot, candidate);
}
static void cb_struct_dim_scoped(cb_scope_record **scope, cb_struct_var *slot, cb_struct *candidate, int prototype) {
    /* A LOCAL allocation belongs to the frame executing DIM, which can be a
     * nested call rather than the frame that declared LOCAL. Keep its null
     * marker as a scope save so return releases this allocation and restores
     * the explicit unsupported-access boundary. Repeated DIM of a live
     * structure adds no save and retains the original contents and aliases. */
    if (!slot->ptr && slot->local_null) cb_capture_struct(scope, slot);
    cb_struct_dim(slot, candidate, prototype);
}
static void cb_struct_copy_values(cb_struct *dst, cb_struct *src) {
    size_t i, j;
    if (!dst || !src) cb_fail("Unknown structure");
    if (!cb_struct_compatible(dst, src)) cb_fail("type mismatch in structure copy");
    if (dst == src) return;${webVduSnapshots ? '\n    if (dst->web_vdu_format) cb_fail("VDU snapshots are assigned through @vdu{}");' : ''}
#ifdef CB_STRUCT_VIEWS
    cb_view_whole(src); cb_view_whole(dst);
#endif
    for (i = 0; i < dst->count; i++) {
        cb_struct_field *fd = &dst->fields[i];
        cb_struct_field *fs = &src->fields[i];
        if (fd->kind == 0) {
            cb_set(&fd->scalar, cb_get(&fs->scalar));
        } else if (fd->kind == 1) {
            for (j = 0; j < fd->array.count; j++)
                cb_set(&fd->array.items[j], cb_get(&fs->array.items[j]));
        } else {
            cb_struct_copy_values(fd->sub, fs->sub);
        }
    }
}
static void cb_struct_swap(cb_struct **a, cb_struct **b) {
    cb_struct *tmp;
    if (!a || !b || !*a || !*b) cb_fail("Unknown structure");
    if (!cb_struct_compatible(*a, *b)) cb_fail("type mismatch in structure SWAP");
    tmp = *a; *a = *b; *b = tmp;
}
static cb_struct_field *cb_struct_find(cb_struct *s, const char *name, int kind) {
    size_t i;
    if (!s) cb_fail_literal("no such variable");
    for (i = 0; i < s->count; i++)
        if (s->fields[i].kind == kind && !strcmp(s->fields[i].name, name)) return &s->fields[i];
    cb_fail_literal("no such variable");
    return NULL;
}
static cb_var *cb_struct_field_var(cb_struct *s, const char *name) {
    cb_struct_field *f = cb_struct_find(s, name, 0);
#ifdef CB_STRUCT_VIEWS
    if (s->bound) cb_view_field(s, (size_t)(f - s->fields));
#endif
    return &f->scalar;
}
/* A scalar member given to a RETURN formal (bbexec.c argue/unret). A bound
 * structure's member is its address when the call starts: the cell carries
 * the value and unret()'s store goes to that address, whatever the
 * structure points at by then and whatever the callee wrote there. An
 * unbound structure keeps its own variables; it is retained so that the
 * member outlives a re-pointing during the call, as the reference's old
 * data block does. */
typedef struct cb_member_return { cb_var cell; int64_t address; cb_struct *owner; int done; } cb_member_return;
static cb_var *cb_struct_return_member(cb_struct *s, const char *name, cb_member_return *m) {
    cb_var *field = cb_struct_field_var(s, name);
    m->done = 0; m->address = 0; m->owner = NULL;
    m->cell.kind = field->kind; m->cell.defined = 0;
#ifdef CB_STRUCT_VIEWS
    if (s->bound) {
        m->address = cb_view_member_address(s, (size_t)(cb_struct_find(s, name, 0) - s->fields));
        m->cell.defined = 1;
        m->cell.value = cb_copy(field->defined ? field->value : cb_zero(field->kind));
        return &m->cell;
    }
#endif
    m->owner = cb_struct_retain(s);
    return field;
}
/* unret()'s store; an error unwinding the call drops it instead. */
static void cb_member_return_finish(cb_member_return *m, int store) {
    if (m->done) return;
    m->done = 1;
    if (m->owner) { cb_struct_release(m->owner); return; }
#ifdef CB_STRUCT_VIEWS
    if (store) cb_view_return_store(m->address, &m->cell);
#endif
    (void)store;
    cb_release(m->cell.value);
}
static cb_array *cb_struct_field_array(cb_struct *s, const char *name) {
    cb_struct_field *f = cb_struct_find(s, name, 1);
#ifdef CB_STRUCT_VIEWS
    if (s->bound) cb_view_field(s, (size_t)(f - s->fields));
#endif
    return &f->array;
}
static cb_struct **cb_struct_field_sub(cb_struct *s, const char *name) {
    cb_struct_field *f = cb_struct_find(s, name, 2);
#ifdef CB_STRUCT_VIEWS
    if (s->bound) cb_view_field(s, (size_t)(f - s->fields));
#endif
    return &f->sub;
}
static cb_struct_array *cb_struct_array_retain(cb_struct_array *sa) {
    if (sa) ++sa->references;
    return sa;
}
static void cb_struct_array_release(cb_struct_array *sa) {
    size_t i;
    if (!sa || --sa->references) return;
    if (sa->items) {
        for (i = 0; i < sa->count; i++) cb_struct_release(sa->items[i]);
        free(sa->items);
    }
    free(sa->bounds);
    free(sa);
}
static void cb_struct_array_bind(cb_struct_array_var *slot, cb_struct_array *sa) {
    cb_struct_array *retained = cb_struct_array_retain(sa);
    cb_struct_array_release(slot->ptr);
    slot->ptr = retained;
}
static void cb_capture_struct_array(cb_scope_record **scope, cb_struct_array_var *slot) {
    cb_scope_record *record = cb_allocate(sizeof *record);
    slot->declared = 1;
    record->array = 5; record->address = slot; record->saved.struct_array = *slot;
    cb_struct_array_retain(slot->ptr);
    record->next = *scope; *scope = record;
}
static void cb_local_struct_array(cb_scope_record **scope, cb_struct_array_var *slot) {
    cb_scope_record *record = cb_allocate(sizeof *record);
    slot->declared = 1;
    record->array = 5; record->address = slot; record->saved.struct_array = *slot;
    record->next = *scope; *scope = record;
    slot->ptr = NULL; slot->declared = 1;
}
static void cb_struct_array_dim(cb_struct_array_var *slot, size_t dims, const int32_t *bounds, const cb_struct *proto, int prototype) {
    size_t i, count = 1, *sizes;
    cb_struct_array *sa;
    if (!proto) cb_fail("Unknown structure");
    if (!dims) cb_fail("wrong number of array dimensions");
    /* Bounds and every member/prototype expression have already executed.
     * Repeating a DIM validates the original format and keeps all values and
     * aliases. Incompatibility must not replace the live descriptor. */
    if (slot->ptr) {
        sa = slot->ptr;
        if (dims != sa->dimensions) cb_fail("Bad DIM statement");
        for (i = 0; i < dims; i++)
            if (bounds[i] < 0 || (uint64_t)bounds[i] + 1 != sa->bounds[i]) cb_fail("Bad DIM statement");
        if (prototype ? sa->items[0]->format_identity != proto->format_identity :
            sa->prototype || !cb_struct_dim_compatible(sa->items[0], proto)) cb_fail("Bad DIM statement");
        return;
    }
    sizes = cb_allocate(dims * sizeof(size_t));
    for (i = 0; i < dims; i++) {
        if (bounds[i] < 0) { free(sizes); cb_fail("negative array dimension"); }
        sizes[i] = (size_t)bounds[i] + 1;
        if (count > SIZE_MAX / sizes[i]) { free(sizes); cb_fail_literal("out of memory"); }
        count *= sizes[i];
    }
    sa = cb_allocate(sizeof *sa);
    sa->references = 1; sa->prototype = prototype; sa->dimensions = dims; sa->count = count; sa->bounds = sizes;
    sa->items = cb_allocate(count * sizeof(cb_struct *));
    for (i = 0; i < count; i++) sa->items[i] = cb_struct_clone_zero(proto);
    cb_struct_array_release(slot->ptr);
    slot->ptr = sa;
}
static cb_struct **cb_struct_array_at(const cb_struct_array *sa, size_t dims, const int32_t *indices) {
    size_t i, index = 0;
    if (!sa || !sa->dimensions) cb_fail("array not dimensioned");
    if (dims != sa->dimensions) cb_fail("wrong number of array subscripts");
    for (i = 0; i < dims; i++) {
        if (indices[i] < 0 || (uint64_t)indices[i] >= sa->bounds[i]) cb_fail("array subscript out of range");
        index = index * sa->bounds[i] + (size_t)indices[i];
    }
    return &sa->items[index];
}
static const cb_struct_array *cb_struct_array_query_array(const cb_struct_array_var *slot) {
    if (!slot->ptr) cb_fail(slot->declared ? "array not dimensioned" : "no such variable");
    return slot->ptr;
}
static cb_value cb_struct_array_query_bound(size_t dimensions, const size_t *bounds, cb_value axis_val) {
    uint32_t axis;
    if (axis_val.string) { cb_release(axis_val); cb_fail_literal("type mismatch: number required"); }
    axis = (uint32_t)(uint64_t)cb_as_int64(axis_val);
    cb_release(axis_val);
    if (!axis || axis > dimensions) cb_fail("array subscript out of range");
    return cb_integer_value((int64_t)(bounds[axis - 1] - 1));
}
#endif
/* Raw VDU/graphics output bypasses PRINT's count and logical line width. */
${wasmWorkspaceCommands ? `static void cb_workspace_spool_byte(unsigned char ch);
` : ''}static void cb_raw(unsigned char ch){${wasmWorkspaceCommands ? 'cb_workspace_spool_byte(ch);' : ''}cb_platform_putchar(ch);}
static void cb_put(unsigned char ch) {
    cb_raw(ch);
    if(ch==13)cb_column=0;
    else if(ch>=32){++cb_column;if(cb_width&&cb_column==cb_width){cb_raw(13);cb_raw(10);cb_column=0;}}
}
static void cb_bytes(const unsigned char *bytes,size_t length){size_t i;for(i=0;i<length;i++)cb_put(bytes[i]);}
static void cb_newline(void){cb_put(13);cb_put(10);}
static void cb_vdu_16(int64_t v){uint16_t word=(uint16_t)v;cb_raw((unsigned char)word);cb_raw((unsigned char)(word>>8));}
static void cb_plot(unsigned char n,int64_t x,int64_t y){cb_raw(25);cb_raw(n);cb_vdu_16(x);cb_vdu_16(y);}
static void cb_spaces(unsigned int count){while(count--)cb_put(' ');}
static void cb_print_spaces(int32_t count){while(count>0){cb_put(' ');--count;}}
static void cb_print_tab(int32_t column){
    uint32_t target=(uint32_t)column,padding;
    if(cb_column>target)cb_newline();
    /* BBC's column comparison and subtraction are unsigned32; the padding
       then narrows to signed32. WIDTH may wrap while emitting that count. */
    padding=target-cb_column;
    if(padding<=INT32_MAX)cb_print_spaces((int32_t)padding);
}
static size_t cb_integer_decimal(char *buffer,int64_t value) {
    char reversed[20];size_t count=0,length=0;
    uint64_t magnitude=value<0?UINT64_C(0)-(uint64_t)value:(uint64_t)value;
    do{reversed[count++]=(char)('0'+magnitude%10);magnitude/=10;}while(magnitude);
    if(value<0)buffer[length++]='-';
    while(count)buffer[length++]=reversed[--count];
    buffer[length]=0;return length;
}
static size_t cb_format_value(char *buffer,size_t capacity,cb_value value,int hex,uint32_t control) {
    unsigned int mode=(control>>16)&3u,precision=(control>>8)&255u;
    char *exponent,*source,*destination;size_t length;int written;
    if(hex) {
        int64_t number=cb_as_int64(value);
        if(number<INT32_MIN||number>INT32_MAX)cb_fail("number too big for hexadecimal conversion");
        uint32_t n=(uint32_t)number;char digits[8];size_t i=0;
        do{digits[i++]="0123456789ABCDEF"[n&15];n>>=4;}while(n);
        if(i>=capacity)return i;
        {size_t j;for(j=0;j<i;j++)buffer[j]=digits[i-1-j];buffer[i]=0;}return i;
    }
    /* VAL can return an infinite real. Fixed format uses lower-case letters,
     * including with the decimal-comma flag. Keep the text identical on
     * hosts with differing printf spellings and on the AVR integer formatter. */
    if(isinf(value.number)) {
        const char *word=mode==2?"-inf":"-INF";
        if(!signbit(value.number))++word;
        length=strlen(word);
        if(length<capacity)memcpy(buffer,word,length+1);
        return length;
    }
    if(mode==0||mode==3) {
        if(!precision)precision=9;
        if(value.integer) {
            char integer[21];length=cb_integer_decimal(integer,value.whole);
            if(length<=precision){if(length<capacity)memcpy(buffer,integer,length+1);return length;}
        }
    } else if(mode==1)precision=precision?precision-1:0;
#ifdef CB_EXACT_DECIMAL_FORMAT
    length=cb_decimal_format_control(buffer,capacity,(double)value.number,mode,precision);
    if(length>=capacity)return length;
#elif defined(CB_REAL_BINARY64)
    written=snprintf(buffer,capacity,mode==1?"%.*E":mode==2?"%.*f":"%.*G",(int)precision,(double)value.number);
    if(written<0)cb_fail("number formatting failed");
    if((size_t)written>=capacity)return (size_t)written;
#else
    written=snprintf(buffer,capacity,mode==1?"%.*LE":mode==2?"%.*Lf":"%.*LG",(int)precision,value.number);
    if(written<0)cb_fail("number formatting failed");
    if((size_t)written>=capacity)return (size_t)written;
#endif
#ifndef CB_EXACT_DECIMAL_FORMAT
    exponent=strchr(buffer,'e');if(!exponent)exponent=strchr(buffer,'E');
    if(exponent){*exponent='E';source=exponent+1;destination=source;
        if(*source=='-')*destination++=*source++;else if(*source=='+')source++;
        while(*source=='0'&&source[1])source++;
        while((*destination++=*source++)){}
        if(mode==1){length=strlen(exponent+1);while(length<3)exponent[1+length++]=' ';exponent[1+length]=0;}
    }
#endif
    if(control&UINT32_C(0x800000)){char *decimal=strchr(buffer,'.');if(decimal)*decimal=',';}
    return strlen(buffer);
}
/* Retain the default conversion entry point for non-screen consumers. */
static size_t cb_format(char *buffer,size_t capacity,long double value,int hex) {
    return cb_format_value(buffer,capacity,cb_number_value(value),hex,UINT32_C(0x900));
}
static cb_value cb_formatted_number(cb_value value,int hex,uint32_t control) {
    char local[96];size_t length=cb_format_value(local,sizeof local,value,hex,control);
    cb_value result;
    if(length<sizeof local)return cb_string_value((const unsigned char *)local,length);
    result=cb_integer_value(0);result.string=1;
    result.text=cb_allocate(sizeof(cb_string)+length+1);
    result.text->references=1;${resetStringView('result.text')}
    result.text->length=cb_format_value((char *)result.text->data,length+1,value,hex,control);
    if(result.text->length>length)cb_fail("number format size changed");
    return result;
}
static uint32_t cb_format_flags(void){return(uint32_t)cb_format_control.value.whole;}
static void cb_print_begin(void){cb_print_width=cb_format_flags()&255u;}
static void cb_print_semicolon(void){cb_print_width=0;}
static void cb_print_comma(void){cb_print_width=cb_format_flags()&255u;if(cb_print_width)while(cb_column%cb_print_width)cb_put(' ');}
static void cb_print_newline(void){cb_newline();}
static void cb_print(cb_value value,int hex) {
    if(value.string)cb_bytes(value.text->data,value.text->length);
    else{cb_value text=cb_formatted_number(value,hex,cb_format_flags()&UINT32_C(0xffff00));size_t length=text.text->length;if(length<cb_print_width)cb_spaces(cb_print_width-(unsigned int)length);cb_bytes(text.text->data,length);cb_release(text);}
    cb_release(value);
}
/* BBC-compatible RND sequence, independently expressed as a 33-bit state
 * update. The sequence and seeding convention are part of language behavior;
 * the permitted BBCSDL evaluator was consulted as a semantic reference. */
static uint32_t cb_random_word;
static unsigned int cb_random_bit,cb_random_ready;
static uint32_t cb_random_next(void) {
    uint32_t old=cb_random_word;
    uint32_t shifted=(old>>1)|((uint32_t)cb_random_bit<<31);
    uint32_t mixed=shifted^(old<<12);
    cb_random_bit=old&1u;cb_random_word=mixed^(mixed>>20);
    return cb_random_word;
}
static cb_value cb_random(int count,cb_value argument) {
    int32_t parameter=count?cb_as_int32(argument):0;uint32_t bits;
    if(!cb_random_ready){cb_random_word=cb_platform_time_cs();cb_random_bit=cb_random_word==0;cb_random_ready=1;}
    if(count&&parameter<0){cb_random_word=(uint32_t)parameter;cb_random_bit=((uint32_t)parameter&0x80000u)==0;return cb_integer_value(parameter);}
    if(count&&(parameter==0||parameter==1)){if(parameter==1)cb_random_next();bits=(cb_random_word<<16)|(cb_random_word>>16);return cb_number_value((long double)bits/4294967296.0L);}
    bits=cb_random_next();
    return cb_integer_value(count?(int64_t)(bits%(uint32_t)parameter+1):
        bits<=INT32_MAX?(int64_t)bits:(int64_t)bits-INT64_C(4294967296));
}
static cb_value cb_builtin(const char *name,int count,cb_value a,cb_value b,cb_value c,int hex) {
    cb_value result=cb_integer_value(0);long double n=0;cb_string *s;size_t start,length,i;
    if(!strcmp(name,"RND"))result=cb_random(count,a);
    else if(!strcmp(name,"LEN"))result=cb_integer_value((int64_t)cb_text(a)->length);
    else if(!strcmp(name,"ASC")){s=cb_text(a);result=cb_integer_value(s->length?s->data[0]:-1);}
    else if(!strcmp(name,"CHR$")){unsigned char ch=(unsigned char)cb_as_int64(a);result=cb_string_value(&ch,1);}
    else if(!strcmp(name,"STR$")){uint32_t control=cb_format_flags();cb_number(a);result=cb_formatted_number(a,hex,control&UINT32_C(0xff000000)?control&UINT32_C(0xffff00):UINT32_C(0x900));}
    else if(!strcmp(name,"VAL"))result=cb_numeric_text((const char *)cb_text(a)->data);
    else if(!strcmp(name,"LEFT$")||!strcmp(name,"RIGHT$")||!strcmp(name,"MID$")) {
        s=cb_text(a);start=0;length=s->length;
        if(!strcmp(name,"MID$")) {
            long double position=cb_as_int32(b);start=position<=1?0:position>(long double)s->length?s->length:(size_t)position-1;
            length=s->length-start;if(count==3){n=cb_as_int32(c);if(n>=0&&n<(long double)length)length=(size_t)n;}
        } else {
            n=count==1?(!strcmp(name,"LEFT$")?(long double)(s->length?s->length-1:0):1):cb_as_int32(b);
            if(n>=0&&n<(long double)length)length=(size_t)n;if(!strcmp(name,"RIGHT$"))start=s->length-length;
        }
        result=cb_string_value(s->data+start,length);
    }
    else if(!strcmp(name,"STRING$")) {
        int64_t repeat=cb_as_int64(a);s=cb_text(b);
        /* BBCSDL converts the count before checking for an empty result. Its
         * repeat count is a full integer, while result lengths stop at INT32_MAX.
         * Include our allocation header in the host/MCU size_t overflow check. */
        if(repeat<=0||s->length==0)result=cb_string_value((const unsigned char *)"",0);
        else {
            if((uint64_t)repeat>INT32_MAX/s->length||
                (uint64_t)repeat>(SIZE_MAX-sizeof(cb_string)-1)/s->length)cb_fail_literal("string too long");
            length=(size_t)repeat*s->length;
            result=cb_string_value((const unsigned char *)"",0);free(result.text);result.text=cb_allocate(sizeof(cb_string)+length+1);result.text->references=1;result.text->length=length;${resetStringView('result.text')}
            for(i=0;i<(size_t)repeat;i++)memcpy(result.text->data+i*s->length,s->data,s->length);result.text->data[length]=0;
        }
    }
    else if(!strcmp(name,"INSTR")) {
        cb_string *needle=cb_text(b);s=cb_text(a);n=count==3?cb_as_int32(c):1;
        start=n<=1?0:n>(long double)s->length?s->length:(size_t)n-1;
        if(needle->length&&needle->length<=s->length&&n<=(long double)s->length){for(i=start;i<=s->length-needle->length;i++)if(!memcmp(s->data+i,needle->data,needle->length)){result=cb_integer_value((int64_t)i+1);break;}}
    }
    else if(!strcmp(name,"SQR")) {
        /* SQR owns its argument, including a string rejected before the
         * domain check. Release that value before a caught type error jumps. */
        if(a.string){cb_release(a);cb_fail_literal("type mismatch: number required");}
        n=cb_number(a);
        if(n<0||isinf(n))cb_fail("Negative root");
        result=cb_number_value(sqrtl(n));
    }
    else {
        long double x=cb_number(a);
        if(!strcmp(name,"ABS"))n=fabsl(x);
        else if(!strcmp(name,"INT"))n=floorl(x);
        else if(!strcmp(name,"SGN"))n=(x>0)-(x<0);
        else if(!strcmp(name,"SIN"))n=sinl(x);
        else if(!strcmp(name,"COS"))n=cosl(x);
        else if(!strcmp(name,"TAN"))n=tanl(x);
        else if(!strcmp(name,"ASN"))n=asinl(x);
        else if(!strcmp(name,"ACS"))n=acosl(x);
        else if(!strcmp(name,"ATN"))n=atanl(x);
        else if(!strcmp(name,"EXP"))n=expl(x);
        else if(!strcmp(name,"LN"))n=logl(x);
        else if(!strcmp(name,"LOG"))n=log10l(x);
        else if(!strcmp(name,"RAD"))n=x*(cb_pi/180);
        else if(!strcmp(name,"DEG"))n=x*(180/cb_pi);
        else cb_fail("unknown generated builtin");
        if(isinf(x)&&!isfinite(n)) {
            if(!strcmp(name,"ABS"))result=cb_real_value(n);
            else if(!strcmp(name,"INT")) {
#ifdef CB_NATIVE_AARCH64
                result=cb_integer_value(cb_int64(n));
#else
                result=cb_real_value(n);
#endif
            }
            else if(!strcmp(name,"EXP"))cb_fail("Exponent range");
            else if(!strcmp(name,"LN")||!strcmp(name,"LOG"))cb_fail_literal("Logarithm range");
            else cb_fail_literal("number too big");
        }
        else if(!strcmp(name,"SGN"))result=cb_integer_value((int64_t)n);
        else if(!strcmp(name,"ABS")&&a.integer&&a.whole!=INT64_MIN)
            result=cb_integer_value(a.whole<0?-a.whole:a.whole);
        else if(!strcmp(name,"INT")&&n>=-9223372036854775808.0L&&n<9223372036854775808.0L)
            result=cb_integer_value((int64_t)n);
        else result=cb_number_value(n);
    }
    cb_release(a);cb_release(b);cb_release(c);return result;
}
static void cb_for_validate(cb_value end,cb_value step){
    (void)cb_number(end);
    if(cb_number(step)==0) {
#ifdef CB_REAL_BINARY64
        /* The binary64 interpreter tests a real negative zero's sign bit as
         * nonzero at STEP entry; retain that profile-specific behavior. */
        if(!step.integer&&signbit(step.number))return;
#endif
        cb_fail("STEP cannot be zero");
    }
}
static int cb_for_next(cb_var *variable,cb_value end,cb_value step){
    cb_value next=cb_binary("+",cb_get(variable),cb_copy(step));
    int comparison=cb_compare(next,end);
    /* NEXT compares the original sum before typed storage truncates it. */
    cb_set(variable,next);
    return cb_number(step)<0?comparison>=0:comparison<=0;
}
static cb_value cb_time_get(void){return cb_integer_value(cb_int32((long double)(uint32_t)(cb_platform_time_cs()+cb_time_offset)));}
static void cb_time_set(cb_value value){cb_time_offset=(uint32_t)cb_as_int32(value)-cb_platform_time_cs();cb_release(value);}
#ifdef CB_HAS_TIME_STRING
static cb_value cb_time_string(void) {
    static const char *const days[7] = {"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"};
    static const char *const months[12] = {"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"};
    time_t now = time(NULL);
    struct tm *tm = localtime(&now);
    char buf[32];
    int n;
    if (!tm) cb_fail("cannot read host wall clock");
    n = snprintf(buf, sizeof buf, "%s.%02d %s %04d,%02d:%02d:%02d",
        days[tm->tm_wday >= 0 && tm->tm_wday < 7 ? tm->tm_wday : 0],
        tm->tm_mday,
        months[tm->tm_mon >= 0 && tm->tm_mon < 12 ? tm->tm_mon : 0],
        tm->tm_year + 1900, tm->tm_hour, tm->tm_min, tm->tm_sec);
    return cb_string_value((const unsigned char *)buf, n > 0 ? (size_t)n : 0);
}
#endif
static int32_t cb_pin_argument(cb_value value){long double n=cb_number(value);int32_t i;if(n<0||n>INT32_MAX||n!=truncl(n))cb_fail_literal("portable pin arguments must be nonnegative integers");i=(int32_t)n;cb_release(value);return i;}
static int32_t cb_delay_argument(cb_value value){long double n=cb_number(value);int32_t i;if(n<0||n>INT32_MAX||n!=truncl(n))cb_fail_literal("portable delay arguments must be nonnegative integers");i=(int32_t)n;cb_release(value);return i;}
static void cb_pin_mode(cb_value pin,cb_value mode){int32_t p=cb_pin_argument(pin),m;cb_string*s=cb_text(mode);if(s->length==5&&!memcmp(s->data,"input",5))m=0;else if(s->length==6&&!memcmp(s->data,"output",6))m=1;else if(s->length==12&&!memcmp(s->data,"input-pullup",12))m=2;else{cb_fail_literal("invalid pin mode");m=0;}cb_release(mode);cb_platform_pin_mode(p,m);}
static void cb_pin_write(cb_value pin,cb_value value){int32_t p=cb_pin_argument(pin),v=cb_pin_argument(value);cb_platform_write(p,v);}
static void cb_pin_toggle(cb_value pin){cb_platform_toggle(cb_pin_argument(pin));}
static cb_value cb_pin_read(cb_value pin){return cb_integer_value(cb_platform_read(cb_pin_argument(pin)));}
static void cb_delay(cb_value duration){cb_platform_delay(cb_delay_argument(duration));}
static cb_value cb_millis(void){return cb_integer_value(cb_platform_millis());}
#ifdef CB_SDK_MICROBIT_MATRIX
static inline void cb_matrix_plot(cb_value x, cb_value y, cb_value brightness) {
    int32_t column = cb_pin_argument(x), row = cb_pin_argument(y), level = cb_pin_argument(brightness);
    if (column > 4 || row > 4) cb_fail_literal("matrix coordinates must be between 0 and 4");
    if (level > 15) cb_fail_literal("matrix brightness must be between 0 and 15");
    crispbasic_microbit_matrix_plot((unsigned)column, (unsigned)row, (unsigned)level);
}
#endif
static unsigned char *cb_input_buffer;
static size_t cb_input_length,cb_input_position;
static int cb_input_line_mode,cb_input_question,cb_input_pending_lf;
static void cb_input_begin(cb_value prompt,int question,int line_mode){cb_string*s=cb_text(prompt);cb_bytes(s->data,s->length);cb_release(prompt);cb_input_question=question;cb_input_line_mode=line_mode;cb_input_length=cb_input_position=0;}
static void cb_input_read_line(void) {
    size_t capacity=32;int ch;free(cb_input_buffer);cb_input_buffer=cb_allocate(capacity);cb_input_length=cb_input_position=0;
    if(cb_input_question){cb_put('?');cb_put(' ');}
    for(;;){ch=cb_platform_getchar();if(cb_input_pending_lf){cb_input_pending_lf=0;if(ch==10)continue;}if(ch==EOF)cb_fail("end of input");if(ch==13||ch==10){cb_input_pending_lf=ch==13;break;}
        if(cb_input_length==255)cb_fail("input line too long");if(cb_input_length+1>=capacity){unsigned char*next;capacity*=2;next=realloc(cb_input_buffer,capacity);if(!next)cb_fail_literal("out of memory");cb_input_buffer=next;}cb_input_buffer[cb_input_length++]=(unsigned char)ch;
    }
    cb_input_buffer[cb_input_length]=0;cb_newline();
}
static cb_value cb_input(int kind) {
    size_t start,length;cb_value value;
    if(cb_input_position>=cb_input_length)cb_input_read_line();
    start=cb_input_position;
    if(cb_input_line_mode){length=cb_input_length-start;cb_input_position=cb_input_length;}
    else {
        while(start<cb_input_length&&cb_input_buffer[start]==' ')start++;
        if(start<cb_input_length&&cb_input_buffer[start]=='"'){
            unsigned char *unquoted=cb_allocate(cb_input_length+1);length=0;cb_input_position=start+1;
            while(cb_input_position<cb_input_length){unsigned char ch=cb_input_buffer[cb_input_position++];if(ch=='"'){if(cb_input_position<cb_input_length&&cb_input_buffer[cb_input_position]=='"')cb_input_position++;else break;}unquoted[length++]=ch;}
            while(cb_input_position<cb_input_length&&cb_input_buffer[cb_input_position]!=',')cb_input_position++;if(cb_input_position<cb_input_length)cb_input_position++;
            value=cb_string_value(unquoted,length);free(unquoted);if(kind!=2)value=cb_builtin("VAL",1,value,cb_number_value(0),cb_number_value(0),0);return value;
        }
        else{cb_input_position=start;while(cb_input_position<cb_input_length&&cb_input_buffer[cb_input_position]!=',')cb_input_position++;length=cb_input_position-start;}
        if(cb_input_position<cb_input_length)cb_input_position++;
    }
    value=cb_string_value(cb_input_buffer+start,length);
    if(kind!=2)value=cb_builtin("VAL",1,value,cb_number_value(0),cb_number_value(0),0);
    return value;
}
static void cb_input_end(void){free(cb_input_buffer);cb_input_buffer=NULL;cb_input_length=cb_input_position=0;}
#ifdef CB_HAS_EVENTS
static int cb_event_timer_active;
#endif
#ifdef CB_HAS_ERROR_TRAPPING
static void cb_discard_scope_to(cb_scope_record **scope, cb_scope_record *end) {
    /* An error discards stack saves; it does not perform a normal return.
     * Keep the current bindings and release only the snapshots being lost.
     * Generated arrays/structures retain owned heap handles. This does not
     * qualify access to abandoned BBCSDL LOCAL allocations on its stack. */
    while (*scope != end) {
        cb_scope_record *record = *scope;
        *scope = record->next;${discardWebMetric}
        if (!record->address || record->array == 7) { free(record); continue; }${discardAccumulator}
#ifdef CB_PRIVATE_BINDINGS
        /* Discarding PRIVATE's save/exit control records neither saves its
         * current value nor clears its active flag. BBCSDL keeps that site
         * reentrant after the stack records needed to exit it are lost. */
        if (record->array == 2 || record->array == 3) { free(record); continue; }
#endif
#ifdef CB_HAS_STRUCTS
        if (record->array == 4) { cb_struct_release(record->saved.structure.ptr); free(record); continue; }
        if (record->array == 5) { cb_struct_array_release(record->saved.struct_array.ptr); free(record); continue; }
#endif
        if (record->array) cb_free_array(&record->saved.vector);
        else if (record->saved.scalar.defined) cb_release(record->saved.scalar.value);
        free(record);
    }
}
#ifdef CB_STAGED_STRUCT_CALLS
typedef struct {
    int kind;
    union { cb_value scalar; cb_array array;
#ifdef CB_HAS_STRUCTS
        cb_struct *structure; cb_struct_array *structures; cb_member_return *member;
#endif
    } value;
} cb_pending_argument;
typedef struct cb_pending_call {
    struct cb_pending_call *prev;
    cb_scope_record **scope_slot;
    cb_pending_argument *arguments;
    size_t count;
} cb_pending_call;
static cb_pending_call *cb_pending_top = NULL;
static void cb_pending_discard(cb_pending_call *call) {
    size_t i;
    for (i = 0; i < call->count; i++) {
        cb_pending_argument *arg = &call->arguments[i];
        if (arg->kind == 1) cb_release(arg->value.scalar);
        else if (arg->kind == 2) cb_free_array(&arg->value.array);
#ifdef CB_HAS_STRUCTS
        else if (arg->kind == 3) cb_struct_release(arg->value.structure);
        else if (arg->kind == 4) cb_struct_array_release(arg->value.structures);
        else if (arg->kind == 5) cb_member_return_finish(arg->value.member, 0);
#endif
    }
    /* Discard saved bindings without restoring them until every parameter has
     * bound. Earlier argument side effects and completed reverse bindings stay
     * visible when a later evaluation or conversion raises an error. */
    if (call->scope_slot) cb_discard_scope_to(call->scope_slot, NULL);
}
#ifdef CB_HAS_STRUCTS
/* The callee's copyback into a structure member's cell stores at once, as
 * unret() does, so RESTORE LOCAL followed by ERROR stores too. */
static void cb_member_return_commit(cb_var *target) {
    cb_pending_call *call;
    size_t i;
    for (call = cb_pending_top; call; call = call->prev)
        for (i = 0; i < call->count; i++)
            if (call->arguments[i].kind == 5 && &call->arguments[i].value.member->cell == target) {
                call->arguments[i].kind = 0;
                cb_member_return_finish(call->arguments[i].value.member, 1);
                return;
            }
}
#endif
#endif
typedef struct cb_call_frame {
    struct cb_call_frame *prev;
    cb_scope_record **scope_slot;
#ifdef CB_HAS_GOSUB
    cb_gosub_stack *gosub_slot;
#endif
} cb_call_frame;
typedef struct cb_err_frame {
    jmp_buf env;
    struct cb_err_frame *prev;
    cb_call_frame *owner_call;
    cb_scope_record **scope_slot;
    cb_scope_record *saved_scope;
#ifdef CB_STAGED_STRUCT_CALLS
    cb_pending_call *saved_pending;
#endif
#ifdef CB_HAS_GOSUB
    cb_gosub_stack *gosub_slot;
    size_t saved_gosub_depth;
#endif
#ifdef CB_HAS_EVENTS
    int saved_timer_active;
#endif
    int is_local;
    int active;
    /* ON ERROR LOCAL OFF: a LOCAL record that traps nothing. */
    int disabled;
} cb_err_frame;
static cb_call_frame *cb_call_top = NULL;
static cb_err_frame *cb_err_top = NULL;
static int32_t cb_err_code = 0;
static int32_t cb_err_line = 0;
static cb_string *cb_err_report = NULL;
static void cb_err_unlink(cb_err_frame *frame) {
    cb_err_frame **pp = &cb_err_top;
    while (*pp) {
        if (*pp == frame) { *pp = frame->prev; frame->prev = NULL; frame->active = 0; return; }
        pp = &(*pp)->prev;
    }
    frame->active = 0;
}
#ifdef CB_HAS_GOSUB
/* A LOCAL handler is a stack record at the depth where it was installed.
 * Crossing that record restores the handler that preceded it. A global
 * handler installed without such a record survives a subroutine return. */
static cb_err_frame *cb_gosub_handler_record(cb_gosub_stack *stack) {
    cb_err_frame *frame;
    for(frame=cb_err_top;frame;frame=frame->prev)
        if(frame->is_local && frame->gosub_slot==stack &&
           frame->saved_gosub_depth==stack->depth)return frame;
    return NULL;
}
static void cb_gosub_restore_handlers(cb_gosub_stack *stack) {
    cb_err_frame *last;
    while((last=cb_gosub_handler_record(stack))!=NULL) {
        while(cb_err_top!=last)cb_err_unlink(cb_err_top);
        cb_err_unlink(last);
    }
}
#endif
static void cb_err_arm(cb_err_frame *frame, cb_call_frame *owner, cb_scope_record **scope_slot,
#ifdef CB_HAS_GOSUB
    cb_gosub_stack *gosub_slot,
#endif
    int is_local) {
    if (frame->active) cb_err_unlink(frame);
    frame->owner_call = owner;
    frame->scope_slot = scope_slot;
    frame->saved_scope = scope_slot ? *scope_slot : NULL;
#ifdef CB_STAGED_STRUCT_CALLS
    frame->saved_pending = cb_pending_top;
#endif
#ifdef CB_HAS_GOSUB
    frame->gosub_slot = gosub_slot;
    frame->saved_gosub_depth = gosub_slot ? gosub_slot->depth : 0;
#endif
#ifdef CB_HAS_EVENTS
    frame->saved_timer_active = cb_event_timer_active;
#endif
    frame->is_local = is_local;
    frame->disabled = 0;
    frame->active = 1;
    if (!is_local) {
        /* Global ON ERROR replaces any active global handler chain. */
        while (cb_err_top && !cb_err_top->is_local) {
            cb_err_frame *old = cb_err_top;
            cb_err_top = old->prev;
            old->prev = NULL;
            old->active = 0;
        }
    }
    frame->prev = cb_err_top;
    cb_err_top = frame;
}
static void cb_err_off(void) {
    while (cb_err_top) {
        cb_err_frame *old = cb_err_top;
        cb_err_top = old->prev;
        old->prev = NULL;
        old->active = 0;
    }
}
static void cb_err_exit_call(cb_call_frame *frame) {
    while (cb_err_top && cb_err_top->owner_call == frame) {
        cb_err_frame *old = cb_err_top;
        cb_err_top = old->prev;
        old->prev = NULL;
        old->active = 0;
    }
    if (cb_call_top == frame) cb_call_top = frame->prev;
}
static void cb_raise_error(int32_t code, const unsigned char *msg, size_t len) {
    cb_err_frame *target = cb_err_top;
    if (!target || target->disabled || code <= 0) return;
#ifdef CB_HAS_EVAL
    cb_eval_window = 0; /* an error ends the statement that could read EVAL's accumulator */
#endif
    cb_err_code = code;
#ifdef CB_HAS_LIBRARIES
    /* bbmain.c report()/setlin(): a library record has line 0 and the
     * error text names the module. */
    cb_err_module = cb_basic_line >= 0x10000 ? cb_basic_line / 0x10000 - 1 : -1;
    cb_err_line = cb_basic_line >= 0x10000 ? 0 : cb_basic_line;
#else
    cb_err_line = cb_basic_line;
#endif
    if (msg) {
        if (cb_err_report) {
            if (--cb_err_report->references == 0) free(cb_err_report);
            cb_err_report = NULL;
        }
        cb_err_report = malloc(sizeof(cb_string) + len + 1);
        if (!cb_err_report) { fprintf(stderr, "BASIC line %lu: out of memory\n", cb_line); ${terminate}(1); }
        cb_err_report->references = 1;${resetStringView('cb_err_report')}
        cb_err_report->length = len;
        if (len) memcpy(cb_err_report->data, msg, len);
        cb_err_report->data[len] = 0;
    }
#ifdef CB_STAGED_STRUCT_CALLS
    while (cb_pending_top != target->saved_pending) {
        cb_pending_call *pending = cb_pending_top;
        cb_pending_top = pending->prev;
        cb_pending_discard(pending);
    }
#endif
    while (cb_call_top && cb_call_top != target->owner_call) {
        cb_call_frame *cf = cb_call_top;
        cb_call_top = cf->prev;
        if (cf->scope_slot) cb_discard_scope_to(cf->scope_slot, NULL);
#ifdef CB_HAS_GOSUB
        if (cf->gosub_slot) cb_gosub_free(cf->gosub_slot);
#endif
    }
    if (target->scope_slot)
        cb_discard_scope_to(target->scope_slot, target->is_local ? target->saved_scope : NULL);
#ifdef CB_HAS_GOSUB
    if (target->gosub_slot) {
        if (!target->is_local) target->gosub_slot->depth = 0;
        else if (target->gosub_slot->depth > target->saved_gosub_depth)
            target->gosub_slot->depth = target->saved_gosub_depth;
    }
#endif
#ifdef CB_HAS_EVENTS
    cb_event_timer_active = target->saved_timer_active;
#endif
    longjmp(target->env, 1);
}
static void cb_err_restore(void) {
    cb_err_frame *old = cb_err_top;
    if (!old || !old->is_local) {
        /* A global handler cannot restore a previous LOCAL checkpoint: an
         * earlier error may already have discarded the saved scope it names.
         * Native BBCSDL makes this fatal; the explicit binary64/WASM profile
         * reports a catchable 255. Native ARM also stores binary64 reals but
         * retains the native error contract. Select by semantic profile, not
         * real storage, and leave the handler chain intact in either case. */
#if CB_FATAL_ERROR_CODE == 255
        static const unsigned char message[] = "ON ERROR not LOCAL";
        cb_raise_error(255, message, sizeof message - 1);
#endif
        fprintf(stderr, "BASIC line %lu: error %d: ON ERROR not LOCAL\n", cb_line, CB_FATAL_ERROR_CODE);
        ${terminate}(1);
    }
    cb_err_top = old->prev;
    old->prev = NULL;
    old->active = 0;
}
/* RESTORE LOCAL: the ON ERROR LOCAL records of this call, newest first.
 * A global handler installed by the routine has no stack record. */
static void cb_err_restore_local(cb_call_frame *frame) {
    while (cb_err_top && cb_err_top->owner_call == frame && cb_err_top->is_local) {
        cb_err_frame *old = cb_err_top;
        cb_err_top = old->prev;
        old->prev = NULL;
        old->active = 0;
    }
}
static void cb_try_trap_fail(const char *message) {
    int32_t code = 0;
    const char *text = message;
    if (!cb_err_top) return;
    if (!strcmp(message, "out of memory")) return;
    if (!strcmp(message, "division by zero")) { code = 18; text = "Division by zero"; }
    else if (!strcmp(message, "Negative root")) { code = 21; }
    else if (!strcmp(message, "Logarithm range")) { code = 22; }
    else if (!strcmp(message, "Exponent range")) { code = 24; }
    else if (!strcmp(message, "Missing ,")) { code = 5; }
    else if (!strcmp(message, "Missing )")) { code = 27; }
    else if (!strcmp(message, "Syntax error")) { code = 16; }
    else if (!strcmp(message, "Bad use of array")) { code = 14; }
    else if (!strcmp(message, "Bad DIM statement")) { code = 10; }
    else if (!strncmp(message, "type mismatch", 13) || !strcmp(message, "number required")) { code = 6; text = "Type mismatch"; }
    else if (!strncmp(message, "number too big", 14) || !strncmp(message, "integer overflow", 16)) { code = 20; text = "Number too big"; }
    else if (!strcmp(message, "array subscript out of range") || !strcmp(message, "subscript out of range") ||
             !strcmp(message, "array dimension out of range")) { code = 15; text = "Bad subscript"; }
    else if (!strcmp(message, "too many array initializers")) { code = 16; text = "Syntax error"; }
    else if (!strcmp(message, "array not dimensioned") || !strncmp(message, "wrong number of array", 21) ||
             !strncmp(message, "negative array", 14) || !strncmp(message, "array already dimensioned", 25)) { code = 14; text = "Bad use of array"; }
    else if (!strcmp(message, "no such variable")) { code = 26; text = "No such variable"; }
    else if (!strcmp(message, "out of DATA")) { code = 42; text = "Out of data"; }
    else if (!strcmp(message, "STEP cannot be zero")) { code = 35; text = "STEP cannot be zero"; }
    else if (!strcmp(message, "Not in a FN or PROC")) { code = 12; }
    else if (!strcmp(message, "Not in a subroutine")) { code = 38; text = "Not in a subroutine"; }
    else if (!strcmp(message, "Not in a function")) { code = 7; }
#ifdef CB_HAS_GOSUB
    else if (!strcmp(message, "Not in a procedure")) { code = 13; }
#endif
    else if (!strcmp(message, "ON range")) { code = 40; text = "ON range"; }
    else if (!strcmp(message, "No such line") || !strcmp(message, "no such line")) { code = 41; text = "No such line"; }
    else if (!strcmp(message, "string too long")) { code = 19; text = "String too long"; }
    else if (!strcmp(message, "Incorrect arguments")) { code = 31; }
    else if (!strcmp(message, "unknown logical pin (expected 0..255)") || !strcmp(message, "portable pin arguments must be nonnegative integers")) { code = 201; text = "Simulation invalid-pin: unknown or invalid logical pin"; }
    else if (!strcmp(message, "invalid pin mode")) { code = 202; text = "Simulation invalid-mode: expected input, output or input-pullup"; }
    else if (!strcmp(message, "digital level must be 0 or 1")) { code = 203; text = "Simulation invalid-level: expected numeric 0 or 1"; }
    else if (!strcmp(message, "portable delay arguments must be nonnegative integers")) { code = 204; text = "Simulation invalid-time: expected nonnegative integer milliseconds"; }
    else if (!strcmp(message, "pin is not configured as an output")) { code = 205; text = "Simulation pin-not-output: pin is not configured as output"; }
    else if (!strcmp(message, "floating input has no stimulus or pull-up")) { code = 206; text = "Simulation floating-input: pin has no stimulus or pull-up"; }
    else { code = 255; }
    cb_raise_error(code, (const unsigned char *)text, strlen(text));
}
static cb_value cb_report_string(void) {
#ifdef CB_HAS_LIBRARIES
    static const unsigned char in_module[] = " in module ";
    if (cb_err_module >= 0 && cb_library_module[cb_err_module]) {
        const cb_string *module = cb_library_module[cb_err_module];
        size_t own = cb_err_report ? cb_err_report->length : 0, length = own + sizeof in_module - 1 + module->length;
        unsigned char *bytes = cb_allocate(length + 1);
        cb_value value;
        if (own) memcpy(bytes, cb_err_report->data, own);
        memcpy(bytes + own, in_module, sizeof in_module - 1);
        if (module->length) memcpy(bytes + own + sizeof in_module - 1, module->data, module->length);
        value = cb_string_value(bytes, length);
        free(bytes);
        return value;
    }
#endif
    if (!cb_err_report) return cb_string_value((const unsigned char *)"", 0);
    return cb_string_value(cb_err_report->data, cb_err_report->length);
}
static void cb_report_print(void) {
#ifdef CB_HAS_LIBRARIES
    if (cb_err_module >= 0 && cb_library_module[cb_err_module]) {
        cb_value value = cb_report_string();
        cb_bytes(value.text->data, value.text->length);
        cb_release(value);
        return;
    }
#endif
    if (cb_err_report) cb_bytes(cb_err_report->data, cb_err_report->length);
}
#endif
#ifdef CB_HAS_EVENTS
/* Revision 5 event traps, in stavar order: TIME, CLOSE, MOVE, SYS, MOUSE.
 * Each holds the compiled handler id (0: none) as an integer variable, so
 * ON ... LOCAL saves and restores it with the routine's other LOCALs and an
 * error discards it exactly as the reference discards its savloc record.
 * cb_event_sent mirrors what the host was last told (operation 23). */
static cb_var cb_event_traps[5] = {{1, 1, {0, 0, NULL, 1, 0}}, {1, 1, {0, 0, NULL, 1, 0}},
    {1, 1, {0, 0, NULL, 1, 0}}, {1, 1, {0, 0, NULL, 1, 0}}, {1, 1, {0, 0, NULL, 1, 0}}};
static int32_t cb_event_sent[5];
/* @msg%, @wparam%, @lparam% of the last delivered event, as getevt sets them. */
static int32_t cb_event_values[3];
/* armed: a trap is set. alert: poll at the next event point regardless of
 * the clock (an event was just delivered, a trap changed, or a waiting
 * request returned). */
static int cb_event_armed, cb_event_alert;
static uint32_t cb_event_polled;
static void cb_event_dispatch(int32_t id);
static int cb_event_is_timer(int32_t id);
#endif
#ifdef CB_HAS_LIBRARIES
/* INSTALL (bbexec.c TINSTALL): the path string is the key; an INSTALL of a
 * string already in the chain does nothing. The library itself was linked
 * at compile time from hash-locked source, so nothing is read here. */
static cb_string **cb_library_paths;
static size_t cb_library_path_count, cb_library_path_capacity;
#ifdef CB_HAS_MEMORY_PROFILE
/* Defined with the memory profile runtime: the current HIMEM address. */
static int64_t cb_library_current_himem(void);
/* libase: HIMEM when the first library of the chain was installed. */
static uint64_t cb_library_base;
#endif
static cb_string *cb_library_copy(const cb_string *text) {
    cb_string *copy = cb_allocate(sizeof(cb_string) + text->length + 1);
    copy->references = 1;${resetStringView('copy')}
    copy->length = text->length;
    if (text->length) memcpy(copy->data, text->data, text->length);
    copy->data[text->length] = 0;
    return copy;
}
static void cb_library_install(int unit, cb_value value) {
    cb_string *path = cb_text(value);
    size_t i;
    /* The chain record stores v.s.l + 5 in its length byte. */
    if (path->length > 250) {
        fprintf(stderr, "BASIC line %lu: unsupported-install: an INSTALL path longer than 250 bytes overflows the reference's library record\n", cb_line);
        ${terminate}(1);
    }
#ifdef CB_HAS_MEMORY_PROFILE
    if (!cb_library_base) cb_library_base = (uint64_t)cb_library_current_himem();
#endif
    for (i = 0; i < cb_library_path_count; i++)
        if (cb_library_paths[i]->length == path->length &&
                (!path->length || !memcmp(cb_library_paths[i]->data, path->data, path->length))) {
            cb_release(value);
            return;
        }
    if (cb_library_path_count == cb_library_path_capacity) {
        size_t capacity = cb_library_path_capacity ? cb_library_path_capacity * 2 : 8;
        cb_string **grown = realloc(cb_library_paths, capacity * sizeof *grown);
        if (!grown) cb_fail_literal("out of memory");
        cb_library_paths = grown;
        cb_library_path_capacity = capacity;
    }
    cb_library_paths[cb_library_path_count++] = cb_library_copy(path);
    if (cb_library_module[unit]) free(cb_library_module[unit]);
    cb_library_module[unit] = cb_library_copy(path);
    cb_library_installed[unit] = 1;
#ifdef CB_HAS_ROUTINES
    cb_routine_installed(unit);
#endif
    cb_release(value);
}
/* procfn: a routine no DEF scan has found raises No such FN/PROC. */
static void cb_library_require(int unit) {
    if (cb_library_installed[unit]) return;
#ifdef CB_HAS_ERROR_TRAPPING
    {
        static const unsigned char message[] = "No such FN/PROC";
        cb_raise_error(29, message, sizeof message - 1);
    }
#endif
    fprintf(stderr, "BASIC line %lu: error 29: No such FN/PROC\n", cb_line);
    ${terminate}(1);
}
#ifdef CB_HAS_MEMORY_PROFILE
/* THIMEML: HIMEM raised above libase discards every library. */
static void cb_library_himem(uint64_t himem) {
    size_t i;
    if (!cb_library_base || himem <= cb_library_base) return;
    cb_library_base = 0;
    for (i = 0; i < cb_library_path_count; i++) free(cb_library_paths[i]);
    cb_library_path_count = 0;
    for (i = 0; i < CB_LIBRARY_COUNT; i++) cb_library_installed[i] = 0;
#ifdef CB_HAS_ROUTINES
    cb_routine_discard();
#endif
}
#endif
#endif
#ifdef CB_GRAPHICS_HOST
/* Every compiled graphics request. With error trapping, the host's Escape
 * report mode (operation 21, revision 4) follows whether a handler is
 * active, so an Escape is raised here as BASIC error 17 for ON ERROR. A
 * program without a handler never sends operation 21: the host then ends it
 * on Escape exactly as before. */
static void cb_platform_graphics_request(int32_t operation, const int32_t *args,
    int32_t arg_count, int32_t *results, int32_t result_count) {
    int32_t status;
#ifdef CB_HAS_ERROR_TRAPPING
    static int32_t reporting = 0;
    static const unsigned char escape[] = "Escape";
    const int32_t wanted = cb_err_top != NULL && !cb_err_top->disabled;
    if (wanted != reporting) {
        reporting = wanted;
        status = cb_platform_graphics_call(21, &wanted, 1, NULL, 0);
        if (status == 17) cb_raise_error(17, escape, sizeof escape - 1);
    }
#endif
    status = cb_platform_graphics_call(operation, args, arg_count, results, result_count);
#ifdef CB_HAS_ERROR_TRAPPING
    if (status == 17 && cb_err_top && !cb_err_top->disabled) cb_raise_error(17, escape, sizeof escape - 1);
#endif
    if (status != 0) cb_fail("graphics host reported Escape without an error handler");
#ifdef CB_HAS_EVENTS
    /* Events queued while INKEY, GET or WAIT waited run at the statement
     * boundary that follows, as the reference's xtrap runs them. */
    if (cb_event_armed && (operation == 3 || operation == 4 || operation == 6)) cb_event_alert = 1;
#endif
}
#endif
#ifdef CB_HAS_EVENTS
static int32_t cb_event_trap_id(int slot) {
    const cb_var *trap = &cb_event_traps[slot];
    return trap->defined ? cb_as_int32(trap->value) : 0;
}
/* Tell the host about every trap that differs from what it holds. Operation
 * 23 never reports Escape. Events the host queued for an earlier handler
 * still run (the reference queues the handler address with each event), so
 * a change also polls at the next event point. */
static void cb_event_sync(void) {
    int slot, armed = 0;
    for (slot = 0; slot < 5; slot++) {
        const int32_t id = cb_event_trap_id(slot);
        if (id != cb_event_sent[slot]) {
            int32_t args[2];
            args[0] = slot + 1;
            args[1] = id;
            if (cb_platform_graphics_call(23, args, 2, NULL, 0) != 0) cb_fail("graphics host rejected an event trap");
            cb_event_sent[slot] = id;
            cb_event_alert = 1;
        }
        armed |= id != 0;
    }
    cb_event_armed = armed;
}
static void cb_event_set(int32_t event, int32_t id) {
    cb_var *trap = &cb_event_traps[event - 1];
    if (trap->defined) cb_release(trap->value);
    trap->value = cb_integer_value(id);
    trap->defined = 1;
    cb_event_sync();
}
/* An event point is a compiled statement boundary where the reference's
 * statement loop calls xtrap. The native SDL notification byte lets us
 * skip operation 24 while its queue is empty. Other hosts check after a
 * trap change, wait or delivered event, and at most once per centisecond
 * otherwise. Each poll delivers one event as an implicit GOSUB; its RETURN
 * is itself a boundary. */
static void cb_event_point(void) {
    cb_event_sync();
    for (;;) {
        int32_t results[4] = {0, 0, 0, 0};
        unsigned long line;
        int timer;
#ifdef CB_HAS_ERROR_TRAPPING
        int32_t basic_line;
#endif
#ifdef CB_NATIVE_EVENT_NOTIFICATION
        const int pending = cb_platform_event_pending();
        if (pending == 0) return;
        if (pending < 0)
#endif
        if (!cb_event_alert) {
            if (!cb_event_armed || cb_platform_time_cs() == cb_event_polled) return;
        }
        cb_event_alert = 0;
        cb_platform_graphics_request(24, NULL, 0, results, 4);
        cb_event_polled = cb_platform_time_cs();
        if (!results[0]) return;
        /* Coalesce ticks that arrive during an active timer handler. After
         * a timer returns, run one statement before serving another tick.
         * Close, mouse, move and system traps retain nested dispatch. */
        cb_event_alert = 1;
        timer = cb_event_is_timer(results[0]);
        if (timer && cb_event_timer_active) return;
        if (timer) cb_event_timer_active = 1;
        cb_event_values[0] = results[1];
        cb_event_values[1] = results[2];
        cb_event_values[2] = results[3];
        line = cb_line;
#ifdef CB_HAS_ERROR_TRAPPING
        basic_line = cb_basic_line;
#endif
        cb_event_dispatch(results[0]);
        cb_line = line;
#ifdef CB_HAS_ERROR_TRAPPING
        cb_basic_line = basic_line;
#endif
        if (timer) {
            cb_event_timer_active = 0;
            return;
        }
    }
}
#endif
static void cb_basic_error(int32_t code,cb_value message){
    cb_string *s=cb_text(message);
    /* BBCSDL uses negative codes and 256 for normal process termination.
     * The message expression is still evaluated and type-checked first. */
    if(code<0||code==256){unsigned int status=code<0?(unsigned int)((-(int64_t)code-1)&255):0;cb_release(message);${terminate}((int)status);}
#ifdef CB_HAS_ERROR_TRAPPING
    if(code>0&&cb_err_top&&!cb_err_top->disabled){
        cb_string *rep=malloc(sizeof(cb_string)+s->length+1);
        if(!rep){fprintf(stderr,"BASIC line %lu: out of memory\n",cb_line);${terminate}(1);}
        rep->references=1;rep->length=s->length;${resetStringView('rep')}
        if(s->length)memcpy(rep->data,s->data,s->length);
        rep->data[s->length]=0;
        cb_release(message);
        if(cb_err_report){if(--cb_err_report->references==0)free(cb_err_report);}
        cb_err_report=rep;
        cb_raise_error(code,NULL,0);
    }
#endif
    fprintf(stderr,"BASIC line %lu: error %ld: ",cb_line,(long)(code?code:CB_FATAL_ERROR_CODE));fwrite(s->data,1,s->length,stderr);fputc('\n',stderr);${terminate}(1);
}
#ifdef CB_HAS_SYS
/* SYS, graphics ABI revision 5, operation 22. The call executes in the
 * native SDL renderer process (src/compiler/sys-call.mjs). Payloads are
 * little-endian bytes; replies are the low and high 32-bit halves of a
 * 64-bit value. One static buffer suffices: every argument is evaluated
 * before encoding starts, and no BASIC code runs while a request is built. */
#define CB_SYS_OPERATION 22
static unsigned char cb_sys_buffer[65536];
static void cb_sys_put(unsigned char *p, uint64_t value, int bytes) {
    int i;
    for (i = 0; i < bytes; i++) p[i] = (unsigned char)((value >> (8 * i)) & 255u);
}
static int64_t cb_sys_request(size_t length) {
    int32_t results[2] = {0, 0};
    uint64_t value;
    cb_platform_graphics_request(CB_SYS_OPERATION, (const int32_t *)(const void *)cb_sys_buffer, (int32_t)length, results, 2);
    value = ((uint64_t)(uint32_t)results[1] << 32) | (uint64_t)(uint32_t)results[0];
    return value <= (uint64_t)INT64_MAX ? (int64_t)value : -(int64_t)(UINT64_MAX - value) - 1;
}
/* A refusal is not a BASIC error: ON ERROR cannot trap it. */
static void cb_sys_refuse(const char *message) {
    fflush(stdout);
    fprintf(stderr, "BASIC line %lu: SYS refused: %s\n", cb_line, message);
    ${terminate}(1);
}
static void cb_sys_error(int32_t code, const char *message) {
    cb_basic_error(code, cb_string_value((const unsigned char *)message, strlen(message)));
}
static int64_t cb_sys_resolve(const char *name, size_t length) {
    cb_sys_buffer[0] = 1;
    memcpy(cb_sys_buffer + 1, name, length);
    return cb_sys_request(length + 1);
}
static int64_t cb_sys_variable(int variable) {
    cb_sys_buffer[0] = 3;
    cb_sys_buffer[1] = (unsigned char)variable;
    return cb_sys_request(2);
}
static void cb_sys_set_variable(int variable, int32_t value) {
    cb_sys_buffer[0] = 4;
    cb_sys_buffer[1] = (unsigned char)variable;
    cb_sys_put(cb_sys_buffer + 2, (uint64_t)(uint32_t)value, 4);
    (void)cb_sys_request(6);
}
/* SYS by address. BBCSDL converts a real with a C cast; only integers,
 * which renderer resolutions return, are admitted. */
static int64_t cb_sys_address(cb_value value) {
    if (value.string) cb_sys_refuse("a SYS function given as a string expression is outside the provider table");
    if (!value.integer) cb_sys_refuse("a SYS function address must be an integer value");
    if ((uint64_t)value.whole < UINT64_C(65536)) cb_sys_error(8, "Address out of range");
    return value.whole;
}
/* bbexec.c counts integer and string arguments separately from reals. */
static void cb_sys_count(int *counts, cb_value value) {
    if (!value.string && !value.integer) { if (++counts[1] > 8) cb_sys_error(31, "Incorrect arguments"); }
    else if (++counts[0] > 16) cb_sys_error(31, "Incorrect arguments");
}
#if defined(CB_OS_NATIVE) && defined(CB_GRAPHICS_HOST)
static void cb_os_sync_directory(void);
#endif
static int64_t cb_sys_call(int64_t address, const cb_value *values, int count) {
    size_t at = 10;
    int i;
#ifdef CB_STRUCT_VIEWS
    cb_view_flush();
#endif
#if defined(CB_OS_NATIVE) && defined(CB_GRAPHICS_HOST)
    /* The renderer runs calls in this program's directory (SYS "system"). */
    cb_os_sync_directory();
#endif
    cb_sys_buffer[0] = 2;
    cb_sys_put(cb_sys_buffer + 1, (uint64_t)address, 8);
    cb_sys_buffer[9] = (unsigned char)count;
    for (i = 0; i < count; i++) {
        cb_value value = values[i];
        if (value.string) {
            cb_string *text = cb_text(value);
            if (text->length > 65534u || text->length + 5u > sizeof cb_sys_buffer - at)
                cb_sys_refuse("SYS string arguments exceed the renderer request limit (65,534 bytes each, 65,536 in all)");
            cb_sys_buffer[at++] = 3;
            cb_sys_put(cb_sys_buffer + at, (uint64_t)text->length, 4);
            at += 4;
            if (text->length) memcpy(cb_sys_buffer + at, text->data, text->length);
            at += text->length;
        } else {
            uint64_t bits;
            if (9u > sizeof cb_sys_buffer - at) cb_sys_refuse("SYS arguments exceed the 65,536-byte renderer request limit");
            if (value.integer) {
                cb_sys_buffer[at++] = 1;
                bits = (uint64_t)value.whole;
            } else {
                double real = (double)value.number;
                cb_sys_buffer[at++] = 2;
                memcpy(&bits, &real, sizeof bits);
            }
            cb_sys_put(cb_sys_buffer + at, bits, 8);
            at += 8;
        }
    }
    return cb_sys_request(at);
}
/* TO a 32-bit variable: bbexec.c stores (int) of the 64-bit result. */
static int64_t cb_sys_int(int64_t value) {
    uint32_t bits = (uint32_t)(uint64_t)value;
    return bits <= INT32_MAX ? (int64_t)bits : (int64_t)bits - INT64_C(4294967296);
}
#endif
static void cb_quit(cb_value value){
    int32_t status=cb_as_int32(value),code;cb_release(value);
    /* QUIT narrows to signed 32 bits before inverting the status into the
     * interpreter's error-control domain. Negative statuses are therefore
     * observable errors or control codes, not ordinary modulo-256 exits. */
    if(status>=0)${terminate}((int)((uint32_t)status&255u));
    if(status==-257)${terminate}(0);
    if(status < -257)cb_fail("QUIT statuses below -257 after signed-32 conversion are outside the compiled subset");
    code=(int32_t)(-(int64_t)status-1);
    fprintf(stderr,"BASIC line %lu: error %ld: %s\n",cb_line,
        (long)(code?code:CB_FATAL_ERROR_CODE),code?"QUIT requested an interpreter error":"No room");
    ${terminate}(1);
}
`;
}

export const fileIORuntime = String.raw`
/* Managed regular-file channels use an original explicit byte-window model.
 * The 256-byte pending window is separate from stdio: a BASIC error or QUIT
 * must not publish that window merely because libc flushes open FILE streams.
 * No interpreter parser, file-control block or implementation is embedded. */
#ifdef CB_WASM_FILE_IO
/* Operations 0–6 are open, close, read, write, seek, tell and delete.
 * Open mode 3 iterates NUL-terminated directory names. Mode 4 appends. */
__attribute__((import_module("crispbasic_file"), import_name("request")))
extern int32_t cb_workspace_request(int32_t operation, int32_t handle, int32_t first, int32_t second);
typedef int32_t cb_stream;
static cb_stream cb_stream_open(const char *path, int mode) {
    return cb_workspace_request(0, mode, (int32_t)(uintptr_t)path, (int32_t)strlen(path));
}
static int cb_stream_close(cb_stream stream) { return cb_workspace_request(1, stream, 0, 0); }
static size_t cb_stream_read(void *bytes, size_t count, cb_stream stream) {
    int32_t amount = cb_workspace_request(2, stream, (int32_t)(uintptr_t)bytes, (int32_t)count);
    return amount < 0 ? 0 : (size_t)amount;
}
static size_t cb_stream_write(const void *bytes, size_t count, cb_stream stream) {
    int32_t amount = cb_workspace_request(3, stream, (int32_t)(uintptr_t)bytes, (int32_t)count);
    return amount < 0 ? 0 : (size_t)amount;
}
static int cb_stream_seek(cb_stream stream, long offset, int whence) {
    return cb_workspace_request(4, stream, (int32_t)offset,
        whence == SEEK_SET ? 0 : whence == SEEK_CUR ? 1 : 2);
}
static long cb_stream_tell(cb_stream stream) { return cb_workspace_request(5, stream, 0, 0); }
#else
#include <sys/stat.h>
#ifdef _WIN32
#include <io.h>
#else
/* ISO C99 mode can hide this POSIX declaration even when the native host
 * provides it. FILE is already declared by the generated prelude. */
extern int fileno(FILE *stream);
#endif
typedef FILE *cb_stream;
static cb_stream cb_stream_open(const char *path, int mode) {
    return fopen(path, mode == 0 ? "rb" : mode == 1 ? "w+b" : "r+b");
}
#define cb_stream_close fclose
#define cb_stream_read(bytes, count, stream) fread(bytes, 1, count, stream)
#define cb_stream_write(bytes, count, stream) fwrite(bytes, 1, count, stream)
#define cb_stream_seek fseek
#define cb_stream_tell ftell
#endif
#define CB_FILE_COUNT 8
#define CB_FILE_WINDOW 256
static struct cb_file_state {
    cb_stream stream;
    int active, failed;
    long start;
    size_t cursor, loaded, dirty;
    unsigned char bytes[CB_FILE_WINDOW];
} cb_files[CB_FILE_COUNT];
/* BASIC arguments have finished evaluating before a file operation begins.
 * Retain its owned temporaries here only until that operation returns so a
 * trapped I/O error cannot abandon them when cb_basic_error longjmps. */
static cb_value cb_file_argument;
static int cb_file_argument_active;
static unsigned char *cb_file_line_bytes;
static void cb_file_cleanup(void) {
    if (cb_file_argument_active) {
        cb_release(cb_file_argument);
        cb_file_argument_active = 0;
    }
    free(cb_file_line_bytes);
    cb_file_line_bytes = NULL;
}
static void cb_file_error(int32_t code, const char *message) {
    cb_file_cleanup();
    cb_basic_error(code, cb_string_value((const unsigned char *)message, strlen(message)));
}
static void cb_file_unsupported(const char *message) {
    cb_file_cleanup();
    /* A compiler/host boundary is not a recoverable BBC BASIC I/O error. */
    fprintf(stderr, "BASIC line %lu: %s\n", cb_line, message);
    exit(1);
}
static int64_t cb_file_channel(cb_value value) {
    int64_t channel;
    if (value.string) {
        cb_release(value);
        cb_file_error(6, "Type mismatch");
    }
    channel = cb_as_int64(value);
    cb_release(value);
    return channel;
}
static struct cb_file_state *cb_file_handle(int64_t channel) {
    if (channel < 0 || channel > CB_FILE_COUNT + 4)
        cb_file_unsupported("raw file handles are outside the compiled managed-file subset");
    if (channel < 5 || !cb_files[channel - 5].stream)
        cb_file_error(222, "Invalid channel");
    return &cb_files[channel - 5];
}
static void cb_file_usable(struct cb_file_state *file) {
    if (file->failed)
        cb_file_unsupported("file operations after a failed buffered write are outside the compiled subset; CLOSE the channel before continuing");
}
static long cb_file_position(struct cb_file_state *file) {
    cb_file_usable(file);
    if (file->cursor > (size_t)(LONG_MAX - file->start))
        cb_file_unsupported("file position exceeds the compiled host offset range");
    return file->start + (long)file->cursor;
}
/* Commit only the written prefix. Existing bytes following that prefix remain
 * unchanged. Callers decide whether a flush failure is visible (CLOSE#0 ignores
 * it) and preserve the still-open channel for a BASIC error handler. */
static int cb_file_flush(struct cb_file_state *file) {
    size_t amount, length = file->dirty;
    if (!length) return 1;
    file->dirty = 0;
    if (cb_stream_seek(file->stream, file->start, SEEK_SET) != 0) { file->failed = 1; return 0; }
    amount = cb_stream_write(file->bytes, length, file->stream);
    if (amount != length) file->failed = 1;
    return amount == length;
}
static void cb_file_window(struct cb_file_state *file) {
    long position;
    cb_file_usable(file);
    if (file->active && file->cursor != file->loaded && file->cursor != CB_FILE_WINDOW) return;
    position = cb_file_position(file);
    if (!cb_file_flush(file)) cb_file_error(189, "Couldn't write to file");
    if (cb_stream_seek(file->stream, position, SEEK_SET) != 0)
        cb_file_error(189, "Couldn't set file pointer");
    file->start = position;
    file->cursor = 0;
    file->loaded = cb_stream_read(file->bytes, CB_FILE_WINDOW, file->stream);
    if (file->loaded < CB_FILE_WINDOW)
        memset(file->bytes + file->loaded, 0, CB_FILE_WINDOW - file->loaded);
    file->active = 1;
}
#ifndef CB_WASM_FILE_IO
static int cb_file_path_is_regular(const char *path) {
#ifdef _WIN32
    struct _stat64 info;
    if (_stat64(path, &info) != 0) return 1;
    return (info.st_mode & _S_IFMT) == _S_IFREG;
#else
    struct stat info;
    if (stat(path, &info) != 0) return 1;
    return S_ISREG(info.st_mode);
#endif
}
static int cb_file_stream_is_regular(FILE *stream) {
#ifdef _WIN32
    struct _stat64 info;
    return _fstat64(_fileno(stream), &info) == 0 && (info.st_mode & _S_IFMT) == _S_IFREG;
#else
    struct stat info;
    return fstat(fileno(stream), &info) == 0 && S_ISREG(info.st_mode);
#endif
}
#endif
static cb_value cb_file_open(cb_value path_val, int mode) {
    cb_string *source = cb_text(path_val);
    char path[256];
    size_t begin = 0, end = source->length, length, i, basename = 0;
    int extension = 0, slot;
    cb_stream stream;
    while (begin < end && source->data[begin] == ' ') begin++;
    for (i = begin; i < end; i++) {
        if (source->data[i] == 0 || source->data[i] == 13 || source->data[i] == 10 || source->data[i] == '"') {
            cb_release(path_val);
            cb_file_unsupported("quoted or control-byte file paths are outside the compiled managed-file subset");
        }
    }
    length = end - begin;
    if (length >= sizeof path) {
        cb_release(path_val);
        cb_file_error(204, "Bad name");
    }
    if (length) memcpy(path, source->data + begin, length);
    cb_release(path_val);
    for (i = 0; i < length; i++)
        if (path[i] == '/' || path[i] == '\\') basename = i + 1;
    for (i = basename; i < length; i++) if (path[i] == '.') extension = 1;
    if (extension && length > basename && path[length - 1] == '.' &&
        (length == basename + 1 || path[length - 2] != '.')) length--;
    else if (!extension && length > basename) {
        if (length + 4 >= sizeof path) cb_file_error(204, "Bad name");
        memcpy(path + length, ".bbc", 4);
        length += 4;
    }
    path[length] = 0;
    if (!strncmp(path, "/dev", 4) || !strncmp(path, "\\\\.\\", 4))
        cb_file_unsupported("device files are outside the compiled managed-file subset");
    for (i = 2; i < length; i++) if (path[i] == ':')
        cb_file_unsupported("device or stream file names are outside the compiled managed-file subset");
#ifndef CB_WASM_FILE_IO
    /* stat follows regular-file symlinks, while refusing known FIFOs before
     * fopen can block. Missing paths remain eligible for ordinary OPENOUT.
     * Recheck the opened descriptor so the pathname alone is not the scope
     * decision if its target changes between these operations. */
    if (!cb_file_path_is_regular(path))
        cb_file_unsupported("non-regular files are outside the compiled managed-file subset");
#endif
    for (slot = 0; slot < CB_FILE_COUNT; slot++) if (!cb_files[slot].stream) break;
#ifdef CB_WASM_FILE_IO
    if (slot == CB_FILE_COUNT) cb_file_error(192, "Too many open files");
#endif
    stream = cb_stream_open(path, mode);
    if (!stream) return cb_integer_value(0);
#ifndef CB_WASM_FILE_IO
    if (!cb_file_stream_is_regular(stream)) {
        cb_stream_close(stream);
        cb_file_unsupported("non-regular files are outside the compiled managed-file subset");
    }
#endif
    if (slot == CB_FILE_COUNT) {
        cb_stream_close(stream);
        cb_file_error(192, "Too many open files");
    }
    memset(&cb_files[slot], 0, sizeof cb_files[slot]);
    cb_files[slot].stream = stream;
    return cb_integer_value(slot + 5);
}
static void cb_file_close(cb_value ch_val) {
    int64_t channel = cb_file_channel(ch_val);
    struct cb_file_state *file;
    int status;
    if (!channel) {
        int i;
        for (i = CB_FILE_COUNT - 1; i >= 0; i--) if (cb_files[i].stream) {
            file = &cb_files[i];
            if (!cb_file_flush(file)) continue;
            cb_stream_close(file->stream);
            memset(file, 0, sizeof *file);
        }
        return;
    }
    file = cb_file_handle(channel);
    if (!cb_file_flush(file)) cb_file_error(189, "Couldn't close file");
    status = cb_stream_close(file->stream);
    memset(file, 0, sizeof *file);
    if (status) cb_file_error(189, "Couldn't close file");
}
static void cb_file_finish(void) {
    cb_file_close(cb_integer_value(0));
}
static int cb_file_read_byte(struct cb_file_state *file, int *at_end) {
    cb_file_window(file);
    if (file->cursor == 0 && file->loaded == 0) {
        *at_end = 1;
        return 0;
    }
    *at_end = 0;
    return file->bytes[file->cursor++];
}
static cb_value cb_file_bget(cb_value ch_val) {
    struct cb_file_state *file = cb_file_handle(cb_file_channel(ch_val));
    int at_end;
    return cb_integer_value(cb_file_read_byte(file, &at_end));
}
static cb_value cb_file_get_line(cb_value ch_val) {
    struct cb_file_state *file = cb_file_handle(cb_file_channel(ch_val));
    size_t capacity = 64, length = 0;
    unsigned char *bytes = cb_allocate(capacity);
    cb_value result;
    int byte, at_end;
    cb_file_line_bytes = bytes;
    for (;;) {
        byte = cb_file_read_byte(file, &at_end);
        if (at_end || byte == 10 || byte == 13) break;
        if (length == capacity) {
            unsigned char *larger;
            if (capacity > SIZE_MAX / 2) cb_file_unsupported("out of memory");
            capacity *= 2;
            larger = realloc(bytes, capacity);
            if (!larger) cb_file_unsupported("out of memory");
            bytes = larger;
            cb_file_line_bytes = bytes;
        }
        bytes[length++] = (unsigned char)byte;
    }
    result = cb_string_value(bytes, length);
    cb_file_cleanup();
    return result;
}
static void cb_file_write_byte(struct cb_file_state *file, unsigned char byte) {
    cb_file_window(file);
    file->bytes[file->cursor++] = byte;
    file->dirty = file->cursor;
}
static void cb_file_bput(int64_t channel, cb_value value, int no_newline) {
    struct cb_file_state *file;
    size_t i;
    if (value.string && !value.text->length && no_newline) { cb_release(value); return; }
    cb_file_argument = value;
    cb_file_argument_active = 1;
    file = cb_file_handle(channel);
    if (value.string) {
        for (i = 0; i < value.text->length; i++) cb_file_write_byte(file, value.text->data[i]);
        if (!no_newline) cb_file_write_byte(file, 10);
    } else {
        /* BBCSDL's unchecked real-to-integer BPUT conversion has native
         * architecture-dependent results outside int64. Keep that boundary
         * explicit rather than substituting a catchable ERR 20. */
        if (!value.integer && (!isfinite(value.number) ||
            value.number < -9223372036854775808.0L || value.number >= 9223372036854775808.0L))
            cb_file_unsupported("numeric BPUT values outside the signed 64-bit range are outside the compiled managed-file subset");
        cb_file_write_byte(file, (unsigned char)cb_as_int64(value));
        if (no_newline) cb_file_error(16, "Syntax error");
    }
    cb_file_cleanup();
}
/* Default BBC file records are untagged: strings end with CR; numbers use
 * four little-endian fraction/sign bytes and an exponent biased by 128.
 * This original arithmetic codec continues the preserved 48bb900 experiment,
 * now using the qualified byte-window transport rather than libc buffering.
 * Neither C struct layout nor the host's long-double representation is part
 * of the format. Alternate interpreter modes require unsupported OS commands. */
static void cb_file_print_item(int64_t channel, cb_value value) {
    struct cb_file_state *file;
    size_t i;
    cb_file_argument = value;
    cb_file_argument_active = 1;
    if (value.string) {
        file = cb_file_handle(channel);
        for (i = 0; i < value.text->length; ++i)
            cb_file_write_byte(file, value.text->data[i]);
        cb_file_write_byte(file, 13);
    } else {
        /* BBCSDL narrows the expression to binary64 before rounding the
         * record's 32 significant bits, with halfway ties away from zero. */
        double number = (double)(value.integer ? (long double)value.whole : value.number);
        uint32_t word = 0;
        int exponent = 0;
        if (!isfinite(number)) cb_file_error(20, "Number too big");
        if (number != 0) {
            int power;
            double fraction = frexp(fabs(number), &power);
            uint64_t significant = (uint64_t)floor(fraction * 4294967296.0 + 0.5);
            if (significant == UINT64_C(4294967296)) {
                significant >>= 1;
                ++power;
            }
            exponent = power + 127;
            if (exponent > 255) cb_file_error(20, "Number too big");
            if (exponent <= 0) exponent = 0;
            else {
                word = (uint32_t)(significant - UINT64_C(2147483648));
                if (number < 0) word |= UINT32_C(0x80000000);
            }
        }
        /* Numeric conversion and overflow precede the first channel lookup,
         * just as value-expression side effects precede the first write. */
        file = cb_file_handle(channel);
        for (i = 0; i < 4; ++i)
            cb_file_write_byte(file, (unsigned char)(word >> (i * 8)));
        cb_file_write_byte(file, (unsigned char)exponent);
    }
    cb_file_cleanup();
}
static cb_value cb_file_input_item(int64_t channel, int kind) {
    struct cb_file_state *file = cb_file_handle(channel);
    int byte, at_end;
    if (kind != 2) {
        uint32_t word = 0;
        unsigned int i, exponent;
        double magnitude;
        /* EOF reads provide zero without advancing the pointer, including
         * the missing suffix of a truncated numeric record. */
        for (i = 0; i < 4; ++i)
            word |= (uint32_t)cb_file_read_byte(file, &at_end) << (i * 8);
        exponent = (unsigned int)cb_file_read_byte(file, &at_end);
        if (!exponent) {
            /* Legacy integer records store a signed two's-complement word
             * with exponent zero, rather than discarding that word. */
            return cb_integer_value(word <= INT32_MAX ? (int64_t)word :
                (int64_t)word - INT64_C(4294967296));
        }
        magnitude = ldexp(1.0 + (double)(word & UINT32_C(0x7fffffff)) /
            2147483648.0, (int)exponent - 128);
        return cb_number_value(word & UINT32_C(0x80000000) ? -magnitude : magnitude);
    } else {
        size_t capacity = 128, length = 0;
        unsigned char *bytes = cb_allocate(capacity);
        cb_value result;
        cb_file_line_bytes = bytes;
        for (;;) {
            byte = cb_file_read_byte(file, &at_end);
            if (at_end || byte == 13) break;
            if (length == capacity) {
                unsigned char *larger;
                if (capacity > SIZE_MAX / 2) cb_file_unsupported("out of memory");
                capacity *= 2;
                larger = realloc(bytes, capacity);
                if (!larger) cb_file_unsupported("out of memory");
                bytes = larger;
                cb_file_line_bytes = bytes;
            }
            bytes[length++] = (unsigned char)byte;
        }
        result = cb_string_value(bytes, length);
        cb_file_cleanup();
        return result;
    }
}
static long cb_file_extent(struct cb_file_state *file) {
    long position = cb_file_position(file), end;
    /* Querying the physical stream publishes earlier completed windows, but
     * leaves the current BASIC write window pending. */
    if (cb_stream_seek(file->stream, 0, SEEK_END) != 0 || (end = cb_stream_tell(file->stream)) < 0)
        cb_file_error(189, "Couldn't set file pointer");
    return position > end ? position : end;
}
static cb_value cb_file_ext(cb_value ch_val) {
    return cb_integer_value(cb_file_extent(cb_file_handle(cb_file_channel(ch_val))));
}
static cb_value cb_file_eof(cb_value ch_val) {
    struct cb_file_state *file = cb_file_handle(cb_file_channel(ch_val));
    cb_file_usable(file);
    /* A complete cached read window can still supply bytes after another
     * channel truncates the underlying file. Partial final windows retain
     * the reference runtime's physical-extent check. */
    if (file->active && file->loaded == CB_FILE_WINDOW &&
        file->cursor > 0 && file->cursor < CB_FILE_WINDOW) return cb_integer_value(0);
    return cb_integer_value(cb_file_position(file) >= cb_file_extent(file) ? -1 : 0);
}
static cb_value cb_file_ptr_get(cb_value ch_val) {
    struct cb_file_state *file = cb_file_handle(cb_file_channel(ch_val));
    cb_file_usable(file);
    if (cb_stream_seek(file->stream, 0, SEEK_CUR) != 0) cb_file_error(189, "Couldn't read file pointer");
    return cb_integer_value(cb_file_position(file));
}
static void cb_file_ptr_set(int64_t channel, cb_value pos_val) {
    int64_t position;
    struct cb_file_state *file;
    if (pos_val.string) { cb_release(pos_val); cb_file_error(6, "Type mismatch"); }
    position = cb_as_int64(pos_val);
    cb_release(pos_val);
    file = cb_file_handle(channel);
    cb_file_usable(file);
    if (!cb_file_flush(file)) cb_file_error(189, "Couldn't write to file");
    if (position > LONG_MAX)
        cb_file_unsupported("file position exceeds the compiled host offset range");
    if (position < 0 || cb_stream_seek(file->stream, (long)position, SEEK_SET) != 0)
        cb_file_error(189, "Couldn't set file pointer");
    file->start = (long)position;
    file->cursor = file->loaded = 0;
    file->active = 0;
}
`;

export function debugRuntime(target, assembler) {
    const wasm = target === 'wasm32-wasi' || target === 'wasm32-brickwright';
    const probe = wasm && assembler === 'nmos6502';
    return String.raw`
/* CrispBASIC source-level debug hook runtime (protocol v1, BSD-3-Clause). */
${wasm ? String.raw`__attribute__((import_module("crispbasic_debug"), import_name("write")))
extern void cb_dbg_write_str(const char *bytes, size_t length);
__attribute__((import_module("crispbasic_debug"), import_name("read_command")))
extern int32_t cb_dbg_read_command_bytes(char *buffer, size_t capacity);` : String.raw`#ifdef _WIN32
#error "Compiled debug protocol v1 requires POSIX file descriptors"
#endif
#include <unistd.h>
#include <poll.h>`}
${probe ? `__attribute__((import_module("crispbasic_debug"), import_name("probe")))
extern int32_t cb_dbg_probe(uint32_t line);` : ''}
#include <errno.h>
typedef struct { const char *name; cb_var *var; } cb_debug_entry;
typedef struct { const char *name; const cb_array *array; } cb_debug_array_entry;
#ifdef CB_HAS_STRUCTS
typedef struct { const char *name; const cb_struct_var *slot; } cb_debug_struct_entry;
static const cb_debug_struct_entry *cb_dbg_structs;
#endif
static const cb_debug_entry *cb_dbg_vars = NULL;
static const cb_debug_array_entry *cb_dbg_arrays = NULL;
${wasm ? '' : 'static int cb_dbg_evt_fd = -1, cb_dbg_cmd_fd = -1, cb_dbg_active = 0;'}
static int cb_dbg_mode = 1; /* 0=continue, 1=step(entry), 2=next, 3=stepOut */
static int cb_dbg_target_depth = 0;
static int cb_debug_depth = 0;
static int cb_dbg_entered = 0;
static unsigned long cb_dbg_bps[64];
static size_t cb_dbg_bp_count = 0;
static int cb_dbg_bp_basic = 0;
static void cb_dbg_finish(int status) {
#ifdef CB_HAS_FILE_IO
    cb_file_finish();
#endif
    exit(status);
}
static void cb_dbg_fail(const char *message) {
    fprintf(stderr, "Compiled debug protocol: %s\n", message);
    cb_dbg_finish(1);
}
${wasm ? '' : String.raw`static int cb_dbg_parse_fd(const char *name) {
    const char *raw = getenv(name);
    char *end = NULL;
    long fd;
    if (!raw || !*raw) return -1;
    errno = 0;
    fd = strtol(raw, &end, 10);
    if (errno || !end || *end || fd < 3 || fd > 1024) return -1;
    return (int)fd;
}
static void cb_dbg_write_str(const char *s, size_t len) {
    size_t off = 0;
    while (off < len) {
        ssize_t n = write(cb_dbg_evt_fd, s + off, len - off);
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) { cb_dbg_fail("event pipe closed"); return; }
        off += (size_t)n;
    }
}`}
static void cb_dbg_write_cstr(const char *s) { cb_dbg_write_str(s, strlen(s)); }
static void cb_dbg_write_json_str(const unsigned char *s, size_t len) {
    size_t i;
    char esc[8];
    cb_dbg_write_str("\"", 1);
    for (i = 0; i < len; i++) {
        unsigned char c = s[i];
        if (c == '"' || c == '\\') { esc[0] = '\\'; esc[1] = (char)c; cb_dbg_write_str(esc, 2); }
        else if (c == '\n') cb_dbg_write_str("\\n", 2);
        else if (c == '\r') cb_dbg_write_str("\\r", 2);
        else if (c == '\t') cb_dbg_write_str("\\t", 2);
        else if (c < 32 || c >= 127) {
            int n = snprintf(esc, sizeof esc, "\\u%04x", (unsigned int)c);
            if (n > 0) cb_dbg_write_str(esc, (size_t)n);
        } else cb_dbg_write_str((const char *)&c, 1);
    }
    cb_dbg_write_str("\"", 1);
}
/* Named scalars, array cells and structure fields use the same wire value. */
static void cb_dbg_emit_value(cb_value value) {
    char numbuf[128];
    int n;
    if (value.string) {
        cb_dbg_write_cstr("\"kind\":\"string\",\"value\":");
        cb_dbg_write_json_str(value.text->data, value.text->length);
        return;
    }
    if (value.integer) {
        n = snprintf(numbuf, sizeof numbuf, "\"kind\":\"integer\",\"value\":\"%lld\"", (long long)value.whole);
    } else if (isinf(value.number)) {
        cb_dbg_write_cstr(signbit(value.number) ? "\"kind\":\"real\",\"value\":\"-inf\"" : "\"kind\":\"real\",\"value\":\"inf\"");
        return;
    } else {
#ifdef CB_REAL_BINARY64
        n = snprintf(numbuf, sizeof numbuf, "\"kind\":\"real\",\"value\":\"%.17g\"", (double)value.number);
#else
        n = snprintf(numbuf, sizeof numbuf, "\"kind\":\"real\",\"value\":\"%.*Lg\"", DECIMAL_DIG, value.number);
#endif
    }
    if (n <= 0 || (size_t)n >= sizeof numbuf) cb_dbg_fail("numeric snapshot overflow");
    cb_dbg_write_str(numbuf, (size_t)n);
}
static void cb_dbg_emit_vars(void) {
    const cb_debug_entry *entry;
    int first = 1;
    cb_dbg_write_cstr("{\"event\":\"variables\",\"variables\":[");
    for (entry = cb_dbg_vars; entry->name; entry++) {
        if (!entry->var->defined) continue;
        if (!first) cb_dbg_write_str(",", 1);
        first = 0;
        cb_dbg_write_cstr("{\"name\":");
        cb_dbg_write_json_str((const unsigned char *)entry->name, strlen(entry->name));
        cb_dbg_write_str(",", 1);
        cb_dbg_emit_value(entry->var->value);
        cb_dbg_write_str("}", 1);
    }
    cb_dbg_write_cstr("]}\n");
}
static const cb_array *cb_dbg_lookup_array(const char *name, size_t length) {
    const cb_debug_array_entry *entry;
    for (entry = cb_dbg_arrays; entry->name; entry++)
        if (strlen(entry->name) == length && !memcmp(entry->name, name, length))
            return entry->array->dimensions ? entry->array : NULL;
    return NULL;
}
static void cb_dbg_list_arrays(void) {
    const cb_debug_array_entry *entry;
    int first = 1;
    cb_dbg_write_cstr("{\"event\":\"arrays\",\"names\":[");
    for (entry = cb_dbg_arrays; entry->name; entry++) {
        if (!entry->array->dimensions) continue;
        if (!first) cb_dbg_write_str(",", 1);
        cb_dbg_write_json_str((const unsigned char *)entry->name, strlen(entry->name));
        first = 0;
    }
    cb_dbg_write_cstr("]}\n");
}
static const cb_var *cb_dbg_lookup_element(const cb_array *array, const size_t *indices, size_t rank) {
    size_t axis, index = 0;
    if (!array || array->dimensions != rank) return NULL;
    for (axis = 0; axis < rank; axis++) {
        if (indices[axis] >= array->bounds[axis]) return NULL;
        index = index * array->bounds[axis] + indices[axis];
    }
#ifdef CB_HAS_RAW_MEMORY
    /* A partially written descriptor or numeric image retains its old C
     * value until repaired. Reading it through BASIC would raise an error. */
    if (cb_raw_pending) {
        cb_raw_image *image = cb_raw_find_items(array->items);
        if (image && image->valid[index] == 2) return NULL;
    }
#endif
    return &array->items[index];
}
typedef struct { const char *text; size_t length; } cb_dbg_name;
static const cb_var *cb_dbg_lookup_field(cb_dbg_name name, cb_dbg_name field) {
#ifdef CB_HAS_STRUCTS
    const cb_debug_struct_entry *entry;
    for (entry = cb_dbg_structs; entry->name; entry++) {
        const cb_struct *s;
        size_t i;
        if (strlen(entry->name) != name.length || memcmp(entry->name, name.text, name.length)) continue;
        s = entry->slot->ptr;
        /* A raw-memory view may have stale member slots. Refreshing it through
         * BASIC would change bookkeeping or raise an error at this stop. */
        if (!s || s->bound) return NULL;
        for (i = 0; i < s->count; i++) {
            const cb_struct_field *f = &s->fields[i];
            if (f->kind == 0 && strlen(f->name) == field.length && !memcmp(f->name, field.text, field.length))
                return &f->scalar;
        }
        break;
    }
#else
    (void)name; (void)field;
#endif
    return NULL;
}
static void cb_dbg_emit_array(const cb_array *array) {
    size_t axis;
    cb_dbg_write_cstr("{\"event\":\"array\",\"upperBounds\":");
    if (array) {
        cb_dbg_write_str("[", 1);
        for (axis = 0; axis < array->dimensions; axis++) {
            char bound[32];
            int n = snprintf(bound, sizeof bound, "%s%zu", axis ? "," : "", array->bounds[axis] - 1);
            if (n <= 0 || (size_t)n >= sizeof bound) cb_dbg_fail("invalid array bound");
            cb_dbg_write_str(bound, (size_t)n);
        }
        cb_dbg_write_str("]", 1);
    } else cb_dbg_write_cstr("null");
    cb_dbg_write_cstr("}\n");
}
static void cb_dbg_emit_cell(const char *event, const cb_var *cell) {
    cb_dbg_write_cstr("{\"event\":\"");
    cb_dbg_write_cstr(event);
    cb_dbg_write_cstr("\",\"value\":");
    if (cell && cell->defined) {
        cb_dbg_write_str("{", 1);
        cb_dbg_emit_value(cell->value);
        cb_dbg_write_str("}", 1);
    } else cb_dbg_write_cstr("null");
    cb_dbg_write_cstr("}\n");
}
${wasm ? String.raw`static int cb_dbg_read_line(char *buf, size_t cap) {
    /* The host copies one command without its LF and adds a NUL. Match the
     * native wire bound, which counts the trailing LF within the 2047 bytes. */
    int32_t count = cb_dbg_read_command_bytes(buf, cap);
    if (count <= 0 || (size_t)count >= cap - 1 || buf[count] != 0 ||
        memchr(buf, 0, (size_t)count)) return -1;
    return 1;
}` : String.raw`static int cb_dbg_read_line(char *buf, size_t cap) {
    size_t len = 0;
    while (len + 1 < cap) {
        char ch;
        ssize_t n = read(cb_dbg_cmd_fd, &ch, 1);
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) { buf[len] = 0; return n == 0 && len == 0 ? 0 : -1; }
        if (ch == '\n') { buf[len] = 0; return 1; }
        if (ch == 0 || (unsigned char)ch > 127) return -1;
        /* Canonical commands end with LF. Preserve other bytes so a CR inside
         * a command name cannot be silently removed to produce a valid token. */
        buf[len++] = ch;
    }
    buf[len] = 0;
    return -1;
}`}
/* Commands use the bounded canonical JSON shape emitted by encodeDebugCommand.
 * Token matching rejects trailing fields, substring lookalikes and partial EOF. */
static const char *cb_dbg_space(const char *p) {
    while (*p == ' ' || *p == '\t') p++;
    return p;
}
static int cb_dbg_token(const char **p, const char *token) {
    const char *start = cb_dbg_space(*p);
    size_t n = strlen(token);
    if (strncmp(start, token, n)) return 0;
    *p = start + n;
    return 1;
}
typedef struct { const cb_array *array; const cb_var *cell; } cb_dbg_selection;
static int cb_dbg_parse_name(const char **cursor, const char *key, int allow_digit, int allow_suffix, cb_dbg_name *out) {
    const char *p = *cursor, *name;
    if (!cb_dbg_token(&p, ",") || !cb_dbg_token(&p, key) || !cb_dbg_token(&p, ":") || !cb_dbg_token(&p, "\"")) return 0;
    name = p;
    p += strspn(p, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_\x60");
    if (p == name || (!allow_digit && *name >= '0' && *name <= '9')) return 0;
    if (allow_suffix) {
        if (*p == '%') { p++; if (*p == '%') p++; }
        else if (*p == '$' || *p == '#' || *p == '&') p++;
    }
    if (*p != '"') return 0;
    out->text = name;
    out->length = (size_t)(p - name);
    *cursor = p + 1;
    return 1;
}
static int cb_dbg_parse_indices(const char **cursor, cb_dbg_selection *selection) {
    const char *p = *cursor;
    size_t indices[32], rank = 0;
    if (!cb_dbg_token(&p, ",") || !cb_dbg_token(&p, "\"indices\"") ||
        !cb_dbg_token(&p, ":") || !cb_dbg_token(&p, "[")) return 0;
    do {
        char *end;
        unsigned long number;
        p = cb_dbg_space(p);
        if (rank == 32 || *p < '0' || *p > '9' || (*p == '0' && p[1] >= '0' && p[1] <= '9')) return 0;
        errno = 0; number = strtoul(p, &end, 10);
        if (errno || number > 2147483647UL) return 0;
        indices[rank++] = (size_t)number;
        p = end;
    } while (cb_dbg_token(&p, ","));
    if (!cb_dbg_token(&p, "]")) return 0;
    if (selection) selection->cell = cb_dbg_lookup_element(selection->array, indices, rank);
    *cursor = p;
    return 1;
}
static int cb_dbg_command(const char *line, cb_dbg_selection *selection) {
    const char *p = line;
    static const char *names[] = {"\"setBreakpoints\"", "\"continue\"", "\"step\"", "\"next\"", "\"stepOut\"", "\"inspect\"", "\"terminate\"", "\"setBasicBreakpoints\"", "\"pause\"", "\"inspectElement\"", "\"inspectArray\"", "\"listArrays\"", "\"inspectField\""};
    const int command_count = (int)(sizeof names / sizeof names[0]);
    unsigned long pending[64];
    size_t count = 0;
    int command;
    if (!cb_dbg_token(&p, "{") || !cb_dbg_token(&p, "\"cmd\"") || !cb_dbg_token(&p, ":")) return 0;
    for (command = 1; command <= command_count; command++) if (cb_dbg_token(&p, names[command - 1])) break;
    if (command > command_count) return 0;
    if (command == 10 || command == 11) {
        cb_dbg_name name;
        if (!cb_dbg_parse_name(&p, "\"name\"", 0, 1, &name)) return 0;
        if (selection) selection->array = cb_dbg_lookup_array(name.text, name.length);
        if (command == 10 && !cb_dbg_parse_indices(&p, selection)) return 0;
    }
    if (command == 13) {
        cb_dbg_name name, field;
        if (!cb_dbg_parse_name(&p, "\"name\"", 0, 0, &name) ||
            !cb_dbg_parse_name(&p, "\"field\"", 1, 1, &field)) return 0;
        if (selection) selection->cell = cb_dbg_lookup_field(name, field);
    }
    if (command == 1 || command == 8) {
        if (!cb_dbg_token(&p, ",") || !cb_dbg_token(&p, "\"lines\"") ||
            !cb_dbg_token(&p, ":") || !cb_dbg_token(&p, "[")) return 0;
        p = cb_dbg_space(p);
        if (*p != ']') for (;;) {
            char *end;
            unsigned long number;
            p = cb_dbg_space(p);
            if (*p < '1' || *p > '9' || count == 64) return 0;
            errno = 0; number = strtoul(p, &end, 10);
            /* BASIC coordinates follow prepareSource's accepted 1..65279
             * range; physical coordinates preserve the v1 signed-32 limit. */
            if (errno || number > (command == 8 ? 65279UL : 2147483647UL)) return 0;
            pending[count++] = number; p = cb_dbg_space(end);
            if (*p != ',') break;
            p++;
        }
        if (!cb_dbg_token(&p, "]")) return 0;
    }
    if (!cb_dbg_token(&p, "}") || *cb_dbg_space(p)) return 0;
    if (command == 1 || command == 8) {
        memcpy(cb_dbg_bps, pending, count * sizeof *pending);
        cb_dbg_bp_count = count;
        cb_dbg_bp_basic = command == 8;
    }
    return command;
}
static int cb_dbg_read_command(cb_dbg_selection *selection) {
    char line[2048];
    int result = cb_dbg_read_line(line, sizeof line), command;
    if (result == 0) cb_dbg_finish(0);
    if (result < 0) cb_dbg_fail("invalid, oversized or truncated command");
    command = cb_dbg_command(line, selection);
    if (!command) cb_dbg_fail("invalid command");
    return command;
}
${wasm ? '' : String.raw`static int cb_dbg_poll_pause(void) {
    struct pollfd fd = {cb_dbg_cmd_fd, POLLIN, 0};
    int ready, command;
    do { ready = poll(&fd, 1, 0); } while (ready < 0 && errno == EINTR);
    if (ready < 0) cb_dbg_fail("command poll failed");
    if (!ready) return 0;
    command = cb_dbg_read_command(NULL);
    if (command == 7) cb_dbg_finish(0);
    if (command != 9) cb_dbg_fail("only pause or terminate is permitted while running");
    return 1;
}`}
static void cb_debug_init(const cb_debug_entry *vars, const cb_debug_array_entry *arrays) {
    cb_dbg_vars = vars;
    cb_dbg_arrays = arrays;
${wasm ? '' : String.raw`    cb_dbg_evt_fd = cb_dbg_parse_fd("CRISPBASIC_DBG_EVT_FD");
    cb_dbg_cmd_fd = cb_dbg_parse_fd("CRISPBASIC_DBG_CMD_FD");
    if (((getenv("CRISPBASIC_DBG_EVT_FD") && *getenv("CRISPBASIC_DBG_EVT_FD")) ||
         (getenv("CRISPBASIC_DBG_CMD_FD") && *getenv("CRISPBASIC_DBG_CMD_FD"))) &&
        (cb_dbg_evt_fd < 0 || cb_dbg_cmd_fd < 0 || cb_dbg_evt_fd == cb_dbg_cmd_fd))
        cb_dbg_fail("invalid pipe descriptor configuration");
    cb_dbg_active = (cb_dbg_evt_fd >= 0 && cb_dbg_cmd_fd >= 0);`}
    cb_dbg_mode = 1;
    cb_debug_depth = 0;
    cb_dbg_entered = 0;
}
${probe ? `/* Keep all three mixed imports even in a one-statement or REM-only
 * program. External linkage with used prevents Clang from specializing
 * this hook to entry only or dropping it during Wasm section GC. */
__attribute__((used))` : 'static'} void cb_debug_hook(unsigned long line, int32_t basic_line, int frame_depth) {
    int hit_bp = 0;
    size_t i;
    const char *reason = NULL;
    /* Each generated frame owns its stable depth. A caught BASIC error can
     * longjmp past any number of ordinary return hooks. */
    cb_debug_depth = frame_depth;
${wasm ? '' : '    if (!cb_dbg_active) return;'}
    for (i = 0; i < cb_dbg_bp_count; i++)
        if (cb_dbg_bps[i] == (cb_dbg_bp_basic ? (unsigned long)basic_line : line)) { hit_bp = 1; break; }
    if (!cb_dbg_entered) { reason = "entry"; cb_dbg_entered = 1; }
    else if (cb_dbg_mode == 1) reason = "step";
    else if (cb_dbg_mode == 2 && cb_debug_depth <= cb_dbg_target_depth) reason = "step";
    else if (cb_dbg_mode == 3 && cb_debug_depth < cb_dbg_target_depth) reason = "step";
    else if (hit_bp) reason = "breakpoint";
${probe ? '    else if (cb_dbg_probe(line)) reason = "pause";' : ''}
${wasm ? '' : '    else if (cb_dbg_poll_pause()) reason = "pause";'}
    if (!reason) return;
    fflush(stdout);
    {
        char evt[160];
        int n = snprintf(evt, sizeof evt, "{\"event\":\"stopped\",\"reason\":\"%s\",\"line\":%lu,\"basicLine\":%ld,\"depth\":%d}\n",
            reason, line, (long)basic_line, cb_debug_depth);
        if (n > 0) cb_dbg_write_str(evt, (size_t)n);
    }
    for (;;) {
        cb_dbg_selection selection = {NULL, NULL};
        switch (cb_dbg_read_command(&selection)) {
            case 1: break;
            case 8: break;
            /* A pause can race the stop event. The existing stop satisfies it. */
            case 9: break;
            case 2: cb_dbg_mode = 0; return;
            case 3: cb_dbg_mode = 1; return;
            case 4: cb_dbg_mode = 2; cb_dbg_target_depth = cb_debug_depth; return;
            case 5: cb_dbg_mode = 3; cb_dbg_target_depth = cb_debug_depth; return;
            case 6: cb_dbg_emit_vars(); break;
            case 7: cb_dbg_finish(0); break;
            case 10: cb_dbg_emit_cell("arrayElement", selection.cell); break;
            case 11: cb_dbg_emit_array(selection.array); break;
            case 12: cb_dbg_list_arrays(); break;
            case 13: cb_dbg_emit_cell("structField", selection.cell); break;
        }
    }
}
`;
}

/* Hosted memory profile 1 needs mmap's anonymous mappings, which glibc and
 * musl hide in strict ISO C99 mode. This must precede every header. */
export const memoryProfilePrelude = `#if defined(__linux__) && !defined(_DEFAULT_SOURCE)
#define _DEFAULT_SOURCE 1
#endif
`;

/* Hosted memory profile 1 (P20-C2): PAGE and HIMEM. The values are native
 * addresses inside an address range reserved for this program alone and laid
 * out like the pinned SDL interpreter's user memory: PAGE is the reservation
 * base plus PAGE_OFFSET (bbcsdl.h: ACCSLEN + &21C00), HIMEM starts at the base
 * plus DEFAULT_RAM (version.h: PAGE_OFFSET + &2000000), and the reservation
 * is MAXIMUM_RAM bytes (version.h), halved while that fails, as long as it
 * stays larger than DEFAULT_RAM. Like the interpreter's heapptr, HIMEM is
 * kept as a 32-bit offset from the base.
 * The compiled program keeps its variables, arrays and strings in host storage
 * outside the range, so nothing occupies it: END equals PAGE. The range has no
 * access rights; no compiled statement reads or writes through an address. A
 * pointer the host allocates elsewhere can never lie between PAGE and HIMEM.
 * Absolute addresses are host-assigned, as they are in the reference. */
export const memoryProfileRuntime = String.raw`
#ifdef _WIN32
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN 1
#endif
#include <windows.h>
#else
#include <sys/mman.h>
#endif
#ifndef CB_MEMORY_PAGE_OFFSET
#define CB_MEMORY_PAGE_OFFSET UINT64_C(0x31C00)
#endif
#define CB_MEMORY_DEFAULT_RAM (CB_MEMORY_PAGE_OFFSET + UINT64_C(0x2000000))
#ifndef CB_MEMORY_MAXIMUM_RAM
#if UINTPTR_MAX == UINT32_MAX
#define CB_MEMORY_MAXIMUM_RAM UINT64_C(0x10000000)
#else
#define CB_MEMORY_MAXIMUM_RAM UINT64_C(0x100000000)
#endif
#endif
#define CB_MEMORY_STACK_NEEDED 512u
static uintptr_t cb_memory_base;
static uint32_t cb_memory_himem;
static uint64_t cb_memory_maximum;
static void cb_memory_reserve(void) {
    uint64_t size = CB_MEMORY_MAXIMUM_RAM;
    if (cb_memory_base) return;
    do {
        void *range;
#ifdef _WIN32
        range = VirtualAlloc(NULL, (SIZE_T)size, MEM_RESERVE, PAGE_NOACCESS);
#else
        int flags = MAP_PRIVATE | MAP_ANON;
#ifdef MAP_NORESERVE
        flags |= MAP_NORESERVE;
#endif
        /* Intel macOS can place both Mach-O images and a reservation with a
         * low hint in the same part of their separate address spaces.
         * Give the compiled graphics program a different arena. The
         * renderer still checks the ranges before admitting raw memory. */
#if defined(__APPLE__) && defined(__x86_64__) && defined(CB_HAS_REMOTE_MEMORY)
        const uintptr_t hint = UINT64_C(0x10000000000);
#else
        const uintptr_t hint = 0x10000000u;
#endif
        range = mmap((void *)hint, (size_t)size, PROT_NONE, flags, -1, 0);
        if (range == MAP_FAILED) range = NULL;
#endif
        if (range) {
            cb_memory_base = (uintptr_t)range;
            cb_memory_maximum = size;
            cb_memory_himem = (uint32_t)CB_MEMORY_DEFAULT_RAM;
            return;
        }
        size /= 2;
    } while (size > CB_MEMORY_DEFAULT_RAM);
    fprintf(stderr, "BASIC line %lu: Couldn't allocate memory\n", cb_line);
    exit(9);
}
static int64_t cb_memory_page(void) {
    cb_memory_reserve();
    return (int64_t)(uint64_t)(cb_memory_base + (uintptr_t)CB_MEMORY_PAGE_OFFSET);
}
static int64_t cb_memory_himem_value(void) {
    cb_memory_reserve();
    return (int64_t)(uint64_t)(cb_memory_base + (uintptr_t)cb_memory_himem);
}
#ifdef CB_HAS_LIBRARIES
static int64_t cb_library_current_himem(void) { return cb_memory_himem_value(); }
#endif
/* bbexec.c THIMEML: align down to 4 and narrow to a pointer, then refuse
 * with fatal error 0 "No room" below END + STACK_NEEDED or when oshwm fails:
 * outside [base, base + MAXIMUM_RAM], or when its 32-bit heapptr result, the
 * low half of the address, is zero. Nothing above HIMEM belongs to the
 * compiled program, so there is no stack to move; linked libraries are
 * discarded when HIMEM rises above their base (cb_library_himem). */
#ifdef CB_HAS_RAW_MEMORY
static uintptr_t cb_raw_end(void);
static void cb_raw_himem_moved(uintptr_t old_himem, uintptr_t new_himem);
#endif
static void cb_memory_set_himem(int64_t request) {
    uintptr_t n = (uintptr_t)((uint64_t)request & ~UINT64_C(3)), end;
    cb_memory_reserve();
#ifdef CB_HAS_RAW_MEMORY
    /* With raw memory, END is the top of the compiled heap in the range. */
    end = cb_raw_end();
#else
    end = cb_memory_base + (uintptr_t)CB_MEMORY_PAGE_OFFSET;
#endif
    if (n < end + CB_MEMORY_STACK_NEEDED || (uint64_t)(n - cb_memory_base) > cb_memory_maximum ||
            (uint32_t)n == 0)
        cb_basic_error(0, cb_string_value((const unsigned char *)"No room", 7));
#ifdef CB_HAS_RAW_MEMORY
    cb_raw_himem_moved(cb_memory_base + (uintptr_t)cb_memory_himem, n);
#endif
    cb_memory_himem = (uint32_t)(n - cb_memory_base);
#ifdef CB_HAS_LIBRARIES
    cb_library_himem((uint64_t)n);
#endif
}
`;
