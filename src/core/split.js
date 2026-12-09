/** Кинетическая типографика на split-type: маски для слов и строк. */
import SplitType from 'split-type';

function wrap(el, className) {
  const mask = document.createElement('span');
  mask.className = className;
  el.parentNode.insertBefore(mask, el);
  mask.appendChild(el);
  return mask;
}

/** Слова + буквы, каждое слово в маске overflow:hidden. Не зависит от ширины — без пересплита. */
export function splitWords(el) {
  const split = new SplitType(el, { types: 'words,chars', tagName: 'span' });
  split.words?.forEach((w) => wrap(w, 'word-mask'));
  return split;
}

/** Строки в масках — для заголовков модалок (сплит в момент открытия, когда ширина известна). */
export function splitLines(el) {
  const split = new SplitType(el, { types: 'lines', tagName: 'span' });
  split.lines?.forEach((l) => wrap(l, 'line-mask'));
  return split;
}
