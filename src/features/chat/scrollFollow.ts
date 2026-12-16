type Viewport = Pick<HTMLElement, 'scrollHeight' | 'clientHeight' | 'scrollTop'>

export function createScrollFollow() {
  let following = true
  return {
    onScroll(view: Viewport) {
      following = view.scrollHeight - view.scrollTop - view.clientHeight <= 2
      return following
    },
    sync(view: Viewport, force = false) {
      if (force) following = true
      if (following) view.scrollTop = view.scrollHeight - view.clientHeight
    },
  }
}
