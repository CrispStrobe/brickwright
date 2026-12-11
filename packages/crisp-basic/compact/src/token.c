/* token.c -- keywords, tokenizer, LIST, line store, variable name table.
   Cold code (ROM 2 when banked). */
#include "cbasic.h"
#include <string.h>

/* keyword table: last character has bit 7 set; order == token order */
static const char kwtab[] =
    "PRIN\xD4" "LE\xD4" "I\xC6" "THE\xCE" "ELS\xC5" "FO\xD2" "T\xCF" "STE\xD0"
    "NEX\xD4" "GOT\xCF" "GOSU\xC2" "RETUR\xCE" "EN\xC4" "STO\xD0" "INPU\xD4"
    "DI\xCD" "RE\xCD" "LIS\xD4" "RU\xCE" "NE\xD7" "CL\xD3"
    "MOD\xC5" "IN\xCB" "BORDE\xD2" "PE\xCE" "PAPE\xD2" "PLO\xD4" "DRA\xD7" "MOV\xC5"
    "LOCAT\xC5" "SOUN\xC4" "EN\xD6" "EN\xD4"
    "AN\xC4" "O\xD2" "NO\xD4" "MO\xC4"
    "SI\xCE" "CO\xD3" "SQ\xD2" "IN\xD4" "AB\xD3" "SG\xCE" "EX\xD0" "LO\xC7"
    "LE\xCE" "LEFT\xA4" "RIGHT\xA4" "MID\xA4" "CHR\xA4" "STR\xA4" "VA\xCC" "AS\xC3"
    "TIM\xC5" "INKEY\xA4"
    "<\xBD" ">\xBD" "<\xBE"
#ifdef HAL_HAS_PEEKPOKE
    "POK\xC5" "PEE\xCB"
#elif defined(CB_LOCO)
    "\xFF" "\xFF"          /* placeholders that match no word: K_EXT follows */
#endif
    ;

#ifdef CB_LOCO
/* extension keywords, in X_ order (cbasic.h) */
static const char xwtab[] =
    "DAT\xC1" "REA\xC4" "RESTOR\xC5" "O\xCE" "WHIL\xC5" "WEN\xC4" "DE\xC6" "RANDOMIZ\xC5"
    "DEFIN\xD4" "DEFREA\xCC" "DEFST\xD2" "CLEA\xD2" "KE\xD9" "SYMBO\xCC" "AFTE\xD2" "EVER\xD9"
    "D\xC9" "E\xC9" "WINDO\xD7" "ORIGI\xCE" "DRAW\xD2" "PLOT\xD2" "MOVE\xD2" "CL\xC7"
    "GRAPHIC\xD3" "TA\xC7" "TAGOF\xC6" "FIL\xCC" "FRAM\xC5" "SPEE\xC4" "CAL\xCC" "CURSO\xD2"
    "MEMOR\xD9" "ZON\xC5" "TRO\xCE" "TROF\xC6" "ERAS\xC5" "LIN\xC5" "DE\xC7" "RA\xC4"
    "RELEAS\xC5" "ERRO\xD2" "RESUM\xC5" "WAI\xD4" "OU\xD4" "MAS\xCB"
    "OPENI\xCE" "OPENOU\xD4" "CLOSEI\xCE" "CLOSEOU\xD4" "WRIT\xC5" "LOA\xC4" "SAV\xC5" "CHAI\xCE"
    "MERG\xC5" "CA\xD4" "WIDT\xC8"
    "RN\xC4" "INKE\xD9" "JO\xD9" "TES\xD4" "TEST\xD2" "XPO\xD3" "YPO\xD3" "REMAI\xCE"
    "AT\xCE" "TA\xCE" "FI\xD8" "ROUN\xC4" "MA\xD8" "MI\xCE" "P\xC9" "STRING\xA4"
    "SPACE\xA4" "INST\xD2" "UPPER\xA4" "LOWER\xA4" "HEX\xA4" "BIN\xA4" "TA\xC2" "SP\xC3"
    "USIN\xC7" "PO\xD3" "VPO\xD3" "S\xD1" "F\xCE" "CIN\xD4" "CREA\xCC" "HIME\xCD"
    "FR\xC5" "ER\xD2" "ER\xCC" "XO\xD2" "UN\xD4" "COPYCHR\xA4" "EO\xC6"
    ;
#endif

u8 vars[MAXVARS][5];
u8 vkind[MAXVARS];
#ifdef CB_LOCO
u8 vint[MAXVARS];       /* integer variable (name%, DEFINT): assignments round */
#endif
u8 nvars;
char names[NAMESZ];
static u16 names_used;
#ifdef CB_LOCO
static u32 defstr;      /* DEFSTR letters: their names without a suffix are strings */
#endif

#ifndef ARENA_AT                /* else a fixed address (hal/cpc/build.sh cpc-fw) */
u8 arena[ARENA_SIZE];
#endif
u8 *prog_end, *arr_top, *str_bot;

static u8 upc(u8 c) { return (c >= 'a' && c <= 'z') ? (u8)(c - 32) : c; }
static u8 isalpha_(u8 c) { c = upc(c); return c >= 'A' && c <= 'Z'; }
static u8 isdigit_(u8 c) { return (u8)(c - '0') < 10; }

/* returns token for word w[0..n) in table k (first token tok) or 0 */
static u8 kw_find(const char *k, u8 tok, const char *w, u8 n)
{
    u8 i;
    while (*k) {
        for (i = 0;; i++) {
            u8 kc = (u8)k[i] & 0x7F;
            if (i >= n || upc((u8)w[i]) != kc) break;
            if ((u8)k[i] & 0x80) { if (i + 1 == n) return tok; break; }
        }
        while (!((u8)*k & 0x80)) k++;
        k++; tok++;
    }
    return 0;
}

#define kw_lookup(w, n) kw_find(kwtab, K_PRINT, w, n)

#ifdef CB_LOCO
static u8 kw_any(const char *w, u8 n)
{
    return kw_find(kwtab, K_PRINT, w, n) ? 1 : kw_find(xwtab, X_FIRST, w, n) ? 2 : 0;
}
static u8 islower_(u8 c) { return c >= 'a' && c <= 'z'; }
/* Locomotive BASIC finds a keyword without a space after it ("DIMvA(9)",
   "FORn=1TO9", "PRINTA"). The letters w[0..n) (src as typed) are no
   keyword: the length of a keyword to split off their front, or 0. THEN
   and ELSE always; in a word typed in mixed case, a keyword in capitals
   followed by lower case ("DIMvA"); in a word typed in capitals, a keyword
   followed by another ("SYMBOLAFTER"); and at the start of a statement, a
   statement keyword followed by a name that is not assigned to (a name
   there would be: "READLO$(R)", "FORX=1"; "IFR=2" in capitals); after a
   value (pv), an operator or TO/STEP/GOTO/GOSUB, as no name can follow a
   value ("A$="x"ORB$="y""). */
/* a name run into THEN or ELSE, in capitals ("IFA=LOTHENPRINT"): the
   length of the name, else 0 */
static u8 name_then(const char *src, const char *w, u8 n)
{
    u8 p, t;
    for (p = 1; p + 4 <= n; p++) {
        if (islower_((u8)src[p - 1])) return 0;
        t = kw_lookup(w + p, 4);
        if (islower_((u8)src[p]) || islower_((u8)src[p + 3])) continue;
        if (t == K_THEN || t == K_ELSE) return kw_any(w, p) ? 0 : p;
    }
    return 0;
}

static u8 kw_split(const char *src, char *w, u8 n, u8 st, u8 pv)
{
    u8 k, i, d, caps;
    const char *a;
    if (src[n] == '$') { w[n] = '$'; if (kw_any(w, n + 1)) return 0; }   /* "LEFT$" */
    for (i = 0; i < n && !islower_((u8)src[i]); i++) ;
    caps = i == n;                              /* the whole word in capitals */
    for (k = n - 1; k >= 2; k--) {
        if (!kw_any(w, k)) continue;
        i = kw_lookup(w, k);
        if (pv && (i == K_AND || i == K_OR || i == K_MOD || i == K_TO || i == K_STEP || i == K_GOTO
                   || i == K_GOSUB || (!i && kw_find(xwtab, X_FIRST, w, k) == X_XOR))) return k;   /* "A=1ORB=2" */
        if ((i == K_THEN || i == K_ELSE) && !islower_((u8)*src)) return k;   /* "THENPRINTA" */
        if (!caps) {                            /* "DIMvA": capitals, then lower case */
            for (i = 0; i < k && !islower_((u8)src[i]); i++) ;
            if (i == k) return k;
        } else if (n - k > 1 && (kw_any(w + k, n - k) || (src[n] == '$' && kw_any(w + k, n - k + 1)))) return k;   /* "SYMBOLAFTER" */
        if (!st) continue;
        i = kw_lookup(w, k);
        if (i ? i >= K_AND || i == K_TO || i == K_STEP
              : kw_find(xwtab, X_FIRST, w, k) >= X_FIRSTFN) continue;
        a = src + n;
        while (isdigit_((u8)*a) || *a == '%' || *a == '!' || *a == '$' || *a == ' ') a++;
        if (*a == '(') {                        /* skip an index: "A(1)=" is assigned to */
            for (d = 0; *a; a++) { if (*a == '(') d++; else if (*a == ')' && !--d) { a++; break; } }
            while (*a == ' ') a++;
        }
        if (*a != '=' || i == K_FOR || (i == K_IF && caps)) return k;
    }
    return 0;
}
#endif

static const char *kw_text(const char *k, u8 t, u8 tok, u8 *len)
{
    while (t != tok) { while (!((u8)*k & 0x80)) k++; k++; t++; }
    *len = 1;
    while (!((u8)k[*len - 1] & 0x80)) (*len)++;
    return k;
}

const char *var_name(u8 idx)
{
    const char *p = names;
    while (idx--) p += (u8)p[0] + 1;
    return p;
}

static u8 var_lookup(const char *w, u8 n, u8 kind)
{
    const char *p = names;
    u8 i;
    for (i = 0; i < nvars; i++) {
        if (vkind[i] == kind && (u8)p[0] == n && !memcmp(p + 1, w, n)) return i;
        p += (u8)p[0] + 1;
    }
    if (nvars >= MAXVARS || names_used + n + 1 > NAMESZ) error(E_MEM);
    names[names_used] = (char)n;
    memcpy(names + names_used + 1, w, n);
    names_used += n + 1;
    vkind[nvars] = kind;
#ifdef CB_LOCO
    vint[nvars] = w[n - 1] == '%';
#endif
    f_zero(vars[nvars]);
    return nvars++;
}

/* tokenize src into dst, returns length (without terminator) */
u8 tokenize(const char *src, u8 *dst)
{
    u8 *o = dst, c, n, t, lastkw = 0;
    char w[40];
#ifdef CB_LOCO
    u8 q, fnn = 0;                       /* fnn: the word after FN is a name */
    u8 st = 1, st0;                      /* at the start of a statement */
    u8 lim;                              /* the longest name here */
    u8 pv, *lt = 0;                      /* the last token was a value; where it starts */
#endif
    while ((c = (u8)*src) != 0) {
        if ((u16)(o - dst) > LINEMAX - 8) error(E_STRLEN);
        if (c == ' ') { src++; continue; }
#ifdef CB_LOCO
        st0 = st;
        st = c == ':';
        pv = lt && (*lt == T_NUM || *lt == T_BYTE || *lt == T_LINE || (*lt >= T_NVAR && *lt <= T_SARR) || *lt == '"' || *lt == ')');
        lt = o;
#endif
        if (c == '"') {
            *o++ = c; src++;
            while (*src && *src != '"') *o++ = (u8)*src++;
            *o++ = '"';
            if (*src) src++;
            lastkw = 0;
            continue;
        }
#ifdef CB_LOCO
        if (c == '\'') {                     /* ' comment = :REM */
            *o++ = ':'; *o++ = K_REM;
            src++;
            while (*src) *o++ = (u8)*src++;
            break;
        }
        if (c == '?') { *o++ = K_PRINT; src++; lastkw = K_PRINT; continue; }
        if (c == '&') {                      /* &hex, &Hhex, &Xbinary: 16 bits */
            *o++ = T_NUM;
            src = loco_num(src, o);
            o += 5; lastkw = 0;
            continue;
        }
#endif
        if (isdigit_(c) || (c == '.' && isdigit_((u8)src[1]))) {
            if (lastkw == K_GOTO || lastkw == K_GOSUB || lastkw == K_THEN || lastkw == K_ELSE) {
                u16 ln = 0;
                while (isdigit_((u8)*src)) ln = ln * 10 + (u16)(*src++ - '0');
                *o++ = T_LINE; *o++ = (u8)ln; *o++ = (u8)(ln >> 8);
#ifdef CB_LOCO
                continue;                      /* ON n GOTO a,b,c: lastkw stays */
#endif
            } else {
                *o++ = T_NUM;
                src = f_parse(src, o);
#ifdef CB_LOCO
                {   /* 0..255 as two bytes: Locomotive's line limit is in text */
                    u32 u;
                    if (f_isint(o, &u) && u < 256) { o[-1] = T_BYTE; *o++ = (u8)u; lastkw = 0; continue; }
                }
#endif
                o += 5;
            }
            lastkw = 0;
            continue;
        }
        if (isalpha_(c)) {
            n = 0;
            while (isalpha_((u8)src[n]) && n < 38) { w[n] = (char)upc((u8)src[n]); n++; }
            t = 0;
#ifdef CB_LOCO
            lim = 38;
            if (src[n] == '.' && isalpha_((u8)src[n + 1])) fnn = 2;   /* "cursor.left": a name */
            if (!fnn && !kw_any(w, n) && (lim = name_then(src, w, n)) != 0) fnn = 2;
            else if (!lim) lim = 38;
            if (!fnn) {
            if (!(w[0] == 'F' && w[1] == 'N') && !kw_any(w, n) && (t = kw_split(src, w, n, st0, pv)) != 0) { n = t; t = 0; }
#endif
            if (src[n] == '$') { w[n] = '$'; t = kw_lookup(w, n + 1); if (t) n++; }
            if (!t) t = kw_lookup(w, n);
            if (t) {
                src += n;
                *o++ = t; lastkw = t;
                if (t == K_REM) { while (*src) *o++ = (u8)*src++; }
#ifdef CB_LOCO
                st = t == K_THEN || t == K_ELSE;
#endif
                continue;
            }
#ifdef CB_LOCO
            t = 0;
            if (src[n] == '$') { w[n] = '$'; t = kw_find(xwtab, X_FIRST, w, n + 1); if (t) n++; }
            if (!t) t = kw_find(xwtab, X_FIRST, w, n);
            if (!t && n > 2 && w[0] == 'F' && w[1] == 'N') {   /* FNname: FN, then the name */
                *o++ = K_EXT; *o++ = X_FN; src += 2;
                for (n = 0; isalpha_((u8)src[n]) && n < 38; n++) w[n] = (char)upc((u8)src[n]);
            } else if (t) {
                src += n;
                *o++ = K_EXT; *o++ = t;
                lastkw = 0;
                fnn = t == X_FN;
                if (t == X_DEFSTR) {           /* DEFSTR a-c,...: applies to the */
                    const char *s = src;       /* lines typed after it */
                    u8 lo, hi;
                    for (;;) {
                        while (*s == ' ' || *s == ',') s++;
                        if (!isalpha_((u8)*s)) break;
                        lo = hi = upc((u8)*s++);
                        while (*s == ' ') s++;
                        if (*s == '-') { s++; while (*s == ' ') s++; if (isalpha_((u8)*s)) hi = upc((u8)*s++); }
                        for (; lo <= hi; lo++) defstr |= 1UL << (lo - 'A');
                    }
                }
                if (t == X_DATA) {             /* DATA: raw text up to ':' */
                    q = 0;
                    while (*src && (q || *src != ':')) { if (*src == '"') q ^= 1; *o++ = (u8)*src++; }
                }
                continue;
            }
            }
#endif
#ifdef CB_LOCO
            if (lim < n) n = lim;
            while ((isalpha_((u8)src[n]) || isdigit_((u8)src[n]) || src[n] == '.') && n < lim) { w[n] = (char)upc((u8)src[n]); n++; }
#else
            while ((isalpha_((u8)src[n]) || isdigit_((u8)src[n])) && n < 38) { w[n] = (char)upc((u8)src[n]); n++; }
#endif
#ifdef CB_LOCO
            fnn = 0;
            if (src[n] == '%') { w[n] = '%'; n++; }
            else if (src[n] == '!') src++;      /* A! is the real A */
#endif
            t = T_NVAR;
            if (src[n] == '$') { w[n++] = '$'; t = T_SVAR; }
#ifdef CB_LOCO
            else if (w[n - 1] != '%' && (defstr >> (w[0] - 'A') & 1)) t = T_SVAR;
#endif
            src += n;
#ifdef CB_LOCO
            { const char *s = src; while (*s == ' ') s++; if (*s == '(' || *s == '[') t += 2; }
#else
            { const char *s = src; while (*s == ' ') s++; if (*s == '(') t += 2; }
#endif
            *o++ = t;
            *o++ = var_lookup(w, n, t);
            lastkw = 0;
            continue;
        }
        if ((c == '<' || c == '>') && (src[1] == '=' || (c == '<' && src[1] == '>'))) {
            *o++ = src[1] == '>' ? K_NE : (c == '<' ? K_LE : K_GE);
            src += 2; lastkw = 0;
            continue;
        }
        if (c == ',' && (lastkw == K_GOTO || lastkw == K_GOSUB)) { *o++ = c; src++; continue; }
#ifdef CB_LOCO
        if (c == '[') c = '(';                  /* [ ] are brackets too */
        else if (c == ']') c = ')';
#endif
        *o++ = upc(c); src++;
        lastkw = 0;
    }
    *o = 0;
    return (u8)(o - dst);
}



void list_line(u8 *line)
{
    u8 *p = line + 3, c, len, i, prev = 1;
    const char *s;
    char buf[20];
    out_u(*(u16 *)(line + 1));
    out_c(' ');
    while ((c = *p) != 0) {
        if (c == T_NUM) { f_tostr(p + 1, buf); out_s(buf); prev = 'A'; }
#ifdef CB_LOCO
        else if (c == T_BYTE) { out_u(p[1]); prev = 'A'; }
#endif
        else if (c == T_LINE) { out_u(*(u16 *)(p + 1)); prev = 'A'; }
        else if (c >= T_NVAR && c <= T_SARR) {
            s = var_name(p[1]);
            for (i = 0; i < (u8)s[0]; i++) out_c(s[i + 1]);
            prev = 'A';
        } else if (c >= 0x80) {
#ifdef CB_LOCO
            if (c == K_EXT) {
                s = kw_text(xwtab, X_FIRST, p[1], &len);
                if (isalpha_(prev) || isdigit_(prev) || prev == '"' || prev == '$' || prev == ')') out_c(' ');
                for (i = 0; i < len; i++) out_c((char)(s[i] & 0x7F));
                if (p[1] < X_FIRSTFN && p[1] != X_DATA && p[2] && p[2] != ':') { out_c(' '); prev = ' '; }
                else prev = '$';
                if (p[1] == X_DATA) { p += 2; while (*p && *p != ':') out_c((char)*p++); continue; }
                p += 2;
                continue;
            }
#endif
            s = kw_text(kwtab, K_PRINT, c, &len);
            if (c < K_LE && (isalpha_(prev) || isdigit_(prev) || prev == '"' || prev == '$' || prev == ')')) out_c(' ');
            for (i = 0; i < len; i++) out_c((char)(s[i] & 0x7F));
            if (c == K_REM) { p++; while (*p) out_c((char)*p++); break; }
            if ((c < K_FIRSTFN || c == K_AND || c == K_OR || c == K_NOT || c == K_MOD || c == K_POKE) && p[1] && p[1] != ':') { out_c(' '); prev = ' '; }
            else prev = '$';
        } else if (c == '"') {
            out_c('"'); p++;
            while (*p && *p != '"') out_c((char)*p++);
            if (*p) out_c('"');
            prev = '"';
            if (!*p) break;
        } else { out_c((char)c); prev = c; }
        p += toklen(p);
    }
    out_c('\n');
}



void new_prog(void)
{
    arena[0] = 0;
    prog_end = arena;
    nvars = 0; names_used = 0;
#ifdef CB_LOCO
    defstr = 0;
#endif
    curline = 0;
    clear_vars();
}

static u8 tb[LINEMAX + 1];

void store_line(u16 num, const char *rest)
{
    u8 n = tokenize(rest, tb), *p = arena, len;
    u16 move;
    while (p[0] && *(u16 *)(p + 1) < num) p += p[0];
    if (p[0] && *(u16 *)(p + 1) == num) {         /* delete old */
        len = p[0];
        memmove(p, p + len, (u16)(prog_end - (p + len)) + 1);
        prog_end -= len;
    }
    if (n) {
        len = (u8)(n + 4);
        if ((u16)(STR_TOP - prog_end) < (u16)len + 64) error(E_MEM);
        move = (u16)(prog_end - p) + 1;
        memmove(p + len, p, move);
        p[0] = len; *(u16 *)(p + 1) = num;
        memcpy(p + 3, tb, n + 1);
        prog_end += len;
    }
    clear_vars();
}
