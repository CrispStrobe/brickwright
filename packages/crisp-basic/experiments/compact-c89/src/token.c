/* token.c -- keywords, tokenizer, LIST, line store, variable name table */
#include "cbasic.h"
#include <string.h>

/* keyword table: last character has bit 7 set; order == token order */
static const char kwtab[] =
    "PRIN\xD4" "LE\xD4" "I\xC6" "THE\xCE" "ELS\xC5" "FO\xD2" "T\xCF" "STE\xD0"
    "NEX\xD4" "GOT\xCF" "GOSU\xC2" "RETUR\xCE" "EN\xC4" "STO\xD0" "INPU\xD4"
    "DI\xCD" "RE\xCD" "LIS\xD4" "RU\xCE" "NE\xD7" "CL\xD3"
    "AN\xC4" "O\xD2" "NO\xD4" "MO\xC4"
    "SI\xCE" "CO\xD3" "SQ\xD2" "IN\xD4" "AB\xD3" "SG\xCE" "EX\xD0" "LO\xC7"
    "LE\xCE" "LEFT\xA4" "RIGHT\xA4" "MID\xA4" "CHR\xA4" "STR\xA4" "VA\xCC" "AS\xC3"
    "<\xBD" ">\xBD" "<\xBE";

u8 vars[MAXVARS][5];
u8 vkind[MAXVARS];
u8 nvars;
char names[NAMESZ];
static u16 names_used;

u8 arena[ARENA_SIZE];
u8 *prog_end, *arr_top, *str_bot;

static u8 upc(u8 c) { return (c >= 'a' && c <= 'z') ? (u8)(c - 32) : c; }
static u8 isalpha_(u8 c) { c = upc(c); return c >= 'A' && c <= 'Z'; }
static u8 isdigit_(u8 c) { return (u8)(c - '0') < 10; }

/* returns token for word w[0..n) or 0 */
static u8 kw_lookup(const char *w, u8 n)
{
    const char *k = kwtab;
    u8 tok = K_PRINT, i;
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

static const char *kw_text(u8 tok, u8 *len)
{
    const char *k = kwtab;
    u8 t = K_PRINT;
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
    f_zero(vars[nvars]);
    return nvars++;
}

/* tokenize src into dst, returns length (without terminator) */
u8 tokenize(const char *src, u8 *dst)
{
    u8 *o = dst, c, n, t, lastkw = 0;
    char w[40];
    while ((c = (u8)*src) != 0) {
        if ((u16)(o - dst) > LINEMAX - 8) error(E_STRLEN);
        if (c == ' ') { src++; continue; }
        if (c == '"') {
            *o++ = c; src++;
            while (*src && *src != '"') *o++ = (u8)*src++;
            *o++ = '"';
            if (*src) src++;
            lastkw = 0;
            continue;
        }
        if (isdigit_(c) || (c == '.' && isdigit_((u8)src[1]))) {
            if (lastkw == K_GOTO || lastkw == K_GOSUB || lastkw == K_THEN || lastkw == K_ELSE) {
                u16 ln = 0;
                while (isdigit_((u8)*src)) ln = ln * 10 + (u16)(*src++ - '0');
                *o++ = T_LINE; *o++ = (u8)ln; *o++ = (u8)(ln >> 8);
            } else {
                *o++ = T_NUM;
                src = f_parse(src, o);
                o += 5;
            }
            lastkw = 0;
            continue;
        }
        if (isalpha_(c)) {
            n = 0;
            while (isalpha_((u8)src[n]) && n < 38) { w[n] = (char)upc((u8)src[n]); n++; }
            t = 0;
            if (src[n] == '$') { w[n] = '$'; t = kw_lookup(w, n + 1); if (t) n++; }
            if (!t) t = kw_lookup(w, n);
            if (t) {
                src += n;
                *o++ = t; lastkw = t;
                if (t == K_REM) { while (*src) *o++ = (u8)*src++; }
                continue;
            }
            while ((isalpha_((u8)src[n]) || isdigit_((u8)src[n])) && n < 38) { w[n] = (char)upc((u8)src[n]); n++; }
            t = T_NVAR;
            if (src[n] == '$') { w[n++] = '$'; t = T_SVAR; }
            src += n;
            { const char *s = src; while (*s == ' ') s++; if (*s == '(') t += 2; }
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
        *o++ = upc(c); src++;
        lastkw = 0;
    }
    *o = 0;
    return (u8)(o - dst);
}

/* length of the token at p */
static u8 toklen(const u8 *p)
{
    u8 c = *p;
    if (c == T_NUM) return 6;
    if (c == T_LINE) return 3;
    if (c >= T_NVAR && c <= T_SARR) return 2;
    return 1;
}

/* advance tp over one token (strings as a whole) */
void skip_token(void)
{
    if (*tp == '"') { tp++; while (*tp && *tp != '"') tp++; if (*tp) tp++; return; }
    tp += toklen(tp);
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
        else if (c == T_LINE) { out_u(*(u16 *)(p + 1)); prev = 'A'; }
        else if (c >= T_NVAR && c <= T_SARR) {
            s = var_name(p[1]);
            for (i = 0; i < (u8)s[0]; i++) out_c(s[i + 1]);
            prev = 'A';
        } else if (c >= 0x80) {
            s = kw_text(c, &len);
            if (c < K_LE && (isalpha_(prev) || isdigit_(prev) || prev == '"' || prev == '$' || prev == ')')) out_c(' ');
            for (i = 0; i < len; i++) out_c((char)(s[i] & 0x7F));
            if (c == K_REM) { p++; while (*p) out_c((char)*p++); break; }
            if ((c < K_FIRSTFN || c == K_AND || c == K_OR || c == K_NOT || c == K_MOD) && p[1] && p[1] != ':') { out_c(' '); prev = ' '; }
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

u8 *find_line(u16 n)
{
    u8 *p = arena;
    if (curline && *(u16 *)(curline + 1) <= n) p = curline;
    while (p[0] && *(u16 *)(p + 1) < n) p += p[0];
    if (!p[0] || *(u16 *)(p + 1) != n) error(E_LINE);
    return p;
}

void clear_vars(void)
{
    u8 i;
    for (i = 0; i < nvars; i++) f_zero(vars[i]);
    arr_top = prog_end + 1;
    str_bot = STR_TOP;
    vsp = 0;
}

void new_prog(void)
{
    arena[0] = 0;
    prog_end = arena;
    nvars = 0; names_used = 0;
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
