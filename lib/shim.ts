// Games run in a sandbox with no access to this site's cookies or storage, which makes the browser
// throw on localStorage. This gives each game its own private copy. The page keeps the saves
// (see components/player.tsx) and hands them back through the frame's name. It also tells the page about
// errors, loading and the steps a game reports with insertToken.event("name"), for the developer's stats.
export const SHIM = `<script>(function(){
var d={};try{var n=JSON.parse(window.name);if(n&&n.ompSave)d=n.ompSave}catch(e){}
function store(data,save){var t=null;function changed(){if(!save)return;clearTimeout(t);t=setTimeout(function(){parent.postMessage({omp:"save",data:data},"*")},150)}
var api={getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(data,k)?data[k]:null},setItem:function(k,v){data[String(k)]=String(v);changed()},removeItem:function(k){delete data[String(k)];changed()},clear:function(){for(var k in data)delete data[k];changed()},key:function(i){return Object.keys(data)[i]||null}};
return new Proxy(api,{get:function(t,k){if(k==="length")return Object.keys(data).length;if(k in t)return t[k];return typeof k==="string"&&k in data?data[k]:undefined},set:function(t,k,v){api.setItem(k,v);return true},deleteProperty:function(t,k){api.removeItem(k);return true}})}
function def(name,s){try{window[name].length}catch(e){try{Object.defineProperty(window,name,{value:s,configurable:true})}catch(e2){}}}
var say=function(m){parent.postMessage(m,"*")};
window.insertToken={event:function(name){say({omp:"step",text:String(name)})}};
addEventListener("error",function(e){if(e.message)say({omp:"error",text:e.message+(e.filename?" ("+(e.filename.split(/[?#]/)[0].split("/").pop()||"game")+":"+e.lineno+")":"")})});
addEventListener("unhandledrejection",function(e){say({omp:"error",text:String(e.reason&&e.reason.message||e.reason)})});
addEventListener("load",function(){say({omp:"loaded",ms:Math.round(performance.now())})});
def("localStorage",store(d,true));def("sessionStorage",store({},false));
})();</script>`.replace(/\n/g, " "); // One line, so line numbers in a game's errors stay right.

export function addShim(html: string) {
  const m = /<head[^>]*>/i.exec(html) ?? /<html[^>]*>/i.exec(html) ?? /<!doctype[^>]*>/i.exec(html);
  const at = m ? m.index + m[0].length : 0;
  return html.slice(0, at) + SHIM + html.slice(at);
}
