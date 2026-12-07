(function(){ var X=window.Calc2026Extra,U=window.UI,$=U.$;
function run(){
  var o={rendimientoAnual:U.num("rend",0),societario:$("soc").checked,base:U.num("basee",0)||null};
  if(!o.rendimientoAnual&&o.rendimientoAnual!==0){ $("out").hidden=true; return; } $("out").hidden=false;
  var r=X.autonomos(o);
  $("o-big").textContent=U.eur.format(r.cuota);
  $("o-sub").innerHTML="<span>Tramo <b>"+U.esc(r.tramo)+"</b></span><span>Rendimiento computable <b>"+U.eur.format(r.rendimientoMensual)+"/mes</b></span><span>Al año <b>"+U.eur0.format(r.anual)+"</b></span>";
  var g=r.desglose, T=r.tipos, P=U.pct;
  $("t1").innerHTML=U.ledger("Cuota mensual sobre una base de "+U.eur.format(r.base),["Concepto","Tipo","Importe"],[
    ["Contingencias comunes",P(T.cc),U.eur.format(g.cc)],["Contingencias profesionales",P(T.atep),U.eur.format(g.atep)],
    ["Cese de actividad",P(T.cese),U.eur.format(g.cese)],["Formación profesional",P(T.fp),U.eur.format(g.fp)],["MEI (equidad intergeneracional)",P(T.mei),U.eur.format(g.mei)]],
    ["Cuota",P(r.tipo),U.eur.format(r.cuota)]);
  $("t2").innerHTML=U.ledger("Tu tramo (Orden de cotización 2026)",null,[["Base mínima",U.eur.format(r.baseMin)],["Base máxima",U.eur.format(r.baseMax)],
    ["Cuota mínima",U.eur.format(r.cuotaMin)],["Cuota máxima",U.eur.format(r.cuotaMax)]]);
  $("o-notes").innerHTML=U.notes(["La cuota es provisional: la Seguridad Social la regulariza cuando Hacienda comunica tus rendimientos reales.","El MEI de 2027 (1,00 %, fijado por la disposición transitoria 43.ª de la LGSS) ya está aplicado. A 7 de diciembre de 2026 la Orden de cotización 2027 no consta en el BOE: el resto de tramos, bases y tipos son los de 2026 (Orden PJC/297/2026).",
    o.base&&(o.base<r.baseMin||o.base>r.baseMax)?"La base elegida estaba fuera de tu tramo y se ha ajustado a sus límites.":null]);
}
U.bind("f",run); })();
