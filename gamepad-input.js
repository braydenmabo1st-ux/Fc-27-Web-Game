/* Shared gamepad polling for menus and match input. */
globalThis.GamepadInput=(()=>{
  function read(){
    try{return Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false)}
    catch{return []}
  }
  function editing(el){
    return !!el&&(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||el.isContentEditable);
  }
  return {read,editing};
})();
