// Runs before first paint so the saved theme never flashes. Default = dark.
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");var r=t==="light"||t==="dark"?t:t==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):"dark";var d=document.documentElement;d.classList.remove("light","dark");d.classList.add(r)}catch(e){}})()`;
