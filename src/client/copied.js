// Spec 0047 row 3: Copy in a command block is an icon, and dsh says 'Copied' only by changing the button's word. While the
// word is another one than before the press, the button carries data-hui-copied and shows a check (styles.css).
const WAIT = 5000 // ms; a refused clipboard changes nothing

export function watchCopied(doc = document) {
  let end
  const click = ({ target }) => {
    const button = target?.closest?.('[data-chat-flow-key] [data-terminal-banner] > button')
    if (!button || button.hasAttribute('data-hui-copied')) return
    const word = button.textContent
    const done = () => {
      clearTimeout(timer)
      seen.disconnect()
      button.removeAttribute('data-hui-copied')
    }
    const seen = new MutationObserver(() => {
      if (button.textContent === word) done()
      else button.setAttribute('data-hui-copied', '')
    })
    const timer = setTimeout(done, WAIT)
    end = done
    seen.observe(button, { characterData: true, childList: true, subtree: true })
  }
  doc.addEventListener('click', click, true)
  return () => {
    doc.removeEventListener('click', click, true)
    end?.()
  }
}
