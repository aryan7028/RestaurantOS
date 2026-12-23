// Runs before the page is painted, so a saved theme choice never "flashes" the wrong colours.
export const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
