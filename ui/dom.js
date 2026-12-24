// Small helps for the page's parts.
export const $ = (id) => document.getElementById(id);
/** An element with its class, its inside (text is only ever put in as text) and its children. */
export function make(tag, name = "", ...inside) {
  const one = document.createElement(tag);
  if (name) one.className = name;
  if (tag === "button") one.type = "button";
  one.append(...inside.filter((each) => each !== null && each !== undefined && each !== false));
  return one;
}
/** A sign or signs from icons.js, which are ours and hold no words. */
export function sign(html, name = "") { const one = make("span", name); one.innerHTML = html; return one; }
export const press = (one, does) => { one.addEventListener("click", does); return one; };
export const wait = (time) => new Promise((done) => setTimeout(done, time * 1000));
