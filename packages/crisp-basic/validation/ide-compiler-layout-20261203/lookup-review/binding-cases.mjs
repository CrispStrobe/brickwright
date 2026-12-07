const lines=(...parts)=>parts.join('\n')+'\n';
export const bindingCases=[
 {name:'nested-local-restores-data-without-error-handlers',source:lines(
  'DIM a{0%,1$}','a.0%=99:a.1$="outer"','PROCfirst','PRINT ;a.0%;":";a.1$','END',
  'DEF PROCfirst','LOCAL a{}','DIM a{0%,1$}','a.0%=7:a.1$="first"','PROCsecond','PRINT ;a.0%;":";a.1$','ENDPROC',
  'DEF PROCsecond','LOCAL a{}','DIM a{0%,1$}','a.0%=9:a.1$="second"','PRINT ;a.0%;":";a.1$','ENDPROC')},
 {name:'private-retains-values-and-restores-caller',source:lines(
  'DIM a{0%,1$}','a.0%=99:a.1$="outer"','PROCprivate(1):PROCprivate(0)','PRINT ;a.0%;":";a.1$','END',
  'DEF PROCprivate(first%)','PRIVATE a{}','IF first% THEN DIM a{0%,1$}:a.0%=5:a.1$="v"',
  'a.0%+=1:a.1$+="!"','PRINT ;a.0%;":";a.1$','ENDPROC')},
 {name:'private-null-stays-catchable-and-restores-dimensioned-local',source:lines(
  'DIM a{0%}','a.0%=99','PROCouter','PRINT ;a.0%','END',
  'DEF PROCouter','LOCAL a{}','DIM a{0%}','a.0%=7','PROCprivate','PRINT ;a.0%','ENDPROC',
  'DEF PROCprivate','PRIVATE a{}','ON ERROR LOCAL PRINT ;ERR;":";REPORT$:ENDPROC','PRINT a.0%','ENDPROC')},
 {name:'parameter-and-local-aliases-restore-without-error-handlers',source:lines(
  'DIM a{0%,1$},p{0%,1$}','a.0%=7:a.1$="actual":p.0%=11:p.1$="caller"','PROCuse(a{})',
  'PRINT ;a.0%;":";a.1$;":";p.0%;":";p.1$','END',
  'DEF PROCuse(p{})','p.0%+=1:p.1$+="!"','LOCAL p{}','DIM p{0%,1$}','p.0%=9:p.1$="local"','PRINT ;p.0%;":";p.1$','ENDPROC')},
 {name:'returned-local-restores-absent-global',source:lines(
  'PROCsetup','ON ERROR PRINT ;ERR;":";REPORT$:END','PRINT a.0%','END',
  'DEF PROCsetup','LOCAL a{}','DIM a{0%}','a.0%=7','ENDPROC')},
 {name:'direct-local-null-prototype-preserves-bad-dim',source:lines(
  '10 PROCtest','20 END','30 DEF PROCtest','40 LOCAL p{}','50 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";REPORT$:ENDPROC',
  '90 DIM a{0{}=p{}}','100 ENDPROC')},
 {name:'private-null-repeated-entry-preserves-caller',source:lines(
  'DIM a{0%}','a.0%=99','PROCprivate:PROCprivate','PRINT ;a.0%','END',
  'DEF PROCprivate','PRIVATE a{}','ON ERROR LOCAL PRINT ;ERR;":";REPORT$:ENDPROC','PRINT a.0%','ENDPROC')},
 {name:'local-null-dimension-in-nested-call-becomes-usable',refusal:true,output:'',source:lines(
  'PROCouter','END','DEF PROCouter','LOCAL a{}','PROCdimension','PRINT ;a.0%','ENDPROC',
  'DEF PROCdimension','DIM a{0%}','a.0%=7','ENDPROC')},
 {name:'local-null-marker-restored-after-parameter-alias',refusal:true,output:'7\r\n',source:lines(
  'DIM a{0%}','a.0%=7','PROCouter','END','DEF PROCouter','LOCAL p{}',
  'ON ERROR LOCAL PRINT "caught":ENDPROC','PROCbind(a{})','PRINT p.0%','ENDPROC',
  'DEF PROCbind(p{})','PRINT ;p.0%','ENDPROC')},
 {name:'local-null-marker-restored-after-private-null',refusal:true,output:'26:No such variable\r\n',source:lines(
  'PROCouter','END','DEF PROCouter','LOCAL a{}','ON ERROR LOCAL PRINT "caught":ENDPROC',
  'PROCprivate','PRINT a.0%','ENDPROC',
  'DEF PROCprivate','PRIVATE a{}','ON ERROR LOCAL PRINT ;ERR;":";REPORT$:ENDPROC','PRINT a.0%','ENDPROC')},
 {name:'local-null-marker-restored-after-inner-local-dimension',refusal:true,output:'9\r\n',source:lines(
  'PROCouter','END','DEF PROCouter','LOCAL a{}','ON ERROR LOCAL PRINT "caught":ENDPROC','PROCinner','PRINT a.0%','ENDPROC',
  'DEF PROCinner','LOCAL a{}','DIM a{0%}','a.0%=9','PRINT ;a.0%','ENDPROC')},
 {name:'local-null-actual-refuses-before-callee',refusal:true,output:'',source:lines(
  'PROCouter','END','DEF PROCouter','LOCAL p{}','ON ERROR LOCAL PRINT "caught":ENDPROC','PROCuse(p{})','ENDPROC',
  'DEF PROCuse(p{})','PRINT "callee"','ENDPROC')},
 {name:'local-null-nested-prototype-refuses-before-traversal',refusal:true,output:'',source:lines(
  'PROCouter','END','DEF PROCouter','LOCAL p{}','ON ERROR LOCAL PRINT "caught":ENDPROC','DIM a{0{}=p.0{}}','ENDPROC')}
];
