'use client'

import { useEffect, useState } from 'react'
import { isNewYearSeason, NEW_YEAR_FORCE } from './newYear'
import { onFestiveChange } from './festive'
import Garland from './Garland'

const FLAKES = Array.from({ length: 42 }, (_, i) => {
  const duration = 11 + (i % 10)
  return {
    left: ((i * 23) % 100) + (i % 7) * 0.3,
    delay: -((i * 3.17) % duration),
    duration,
    size: 8 + (i % 12),
    drift: 18 + (i * 13) % 50,
    kind: i % 3,
    sway: 5 + (i % 6),
  }
})

const MARKS = ['❄', '❅', '❆']

function driftPath(width, kind) {
  const h = 15
  const steps = Math.max(4, Math.round(width / 54))
  let d = `M0 ${h} L0 ${h}`
  for (let i = 1; i < steps; i++) {
    const x = (width * i) / steps
    const cy = 1 + ((i + kind) % 3) * 3.5
    const px = (width * (i - 0.5)) / steps
    d += ` Q ${px} ${cy} ${x} ${5 + ((i + kind) % 2) * 2}`
  }
  d += ` Q ${(width * (steps - 0.5)) / steps} ${h - 3} ${width} ${h} L${width} ${h} Z`
  return d
}

function capPath(width, kind) {
  const h = 18
  return (
    `M0 0 L${width} 0 L${width} 8 ` +
    `C ${width - 10} ${12 + (kind % 2)} ${width * 0.82} ${h - 1} ${width * 0.68} ${h - 4} ` +
    `Q ${width * 0.5} ${h + 1} ${width * 0.32} ${h - 4} ` +
    `C ${width * 0.18} ${h - 1} 10 ${12 + (kind % 2)} 0 8 Z`
  )
}

function isHost(el) {
  if (el.closest('footer, nav, header, [role="dialog"], [role="menu"]')) return false
  const r = el.getBoundingClientRect()
  return r.width > 160 && r.height > 56
}

function pickHosts(selector) {
  const cards = [...document.querySelectorAll(selector)].filter(isHost)
  return cards.filter((el) => !cards.some((other) => other !== el && el.contains(other)))
}

function paint(el, kind) {
  const style = getComputedStyle(el)
  const inside = ['hidden', 'auto', 'scroll', 'clip'].includes(style.overflowY)
  const rl = inside ? 0 : parseFloat(style.borderTopLeftRadius) || 0
  const rr = inside ? 0 : parseFloat(style.borderTopRightRadius) || 0
  const w = Math.round(el.clientWidth - rl - rr)
  if (w < 80) {
    detach(el)
    return
  }
  const h = inside ? 20 : 16
  let svg = el.querySelector(':scope > .newyear-drift')
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path'))
    if (style.position === 'static') {
      el.dataset.nyPos = '1'
      el.style.position = 'relative'
    }
    el.appendChild(svg)
  }
  svg.setAttribute('class', inside ? 'newyear-drift newyear-drift--in' : 'newyear-drift')
  svg.style.left = inside ? '' : `${rl}px`
  svg.style.width = inside ? '' : `${w}px`
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
  svg.querySelector('path').setAttribute('d', inside ? capPath(w, kind) : driftPath(w, kind))
}

function detach(el) {
  el.querySelector(':scope > .newyear-drift')?.remove()
  if (el.dataset.nyPos) {
    el.style.position = ''
    delete el.dataset.nyPos
  }
}

export default function NewYearDecor({ hosts = 'main .ny-snow-host' }) {
  const [on, setOn] = useState(false)

  useEffect(() => {
    const check = () => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')
      setOn(isNewYearSeason() && (NEW_YEAR_FORCE || !reduce?.matches))
    }
    check()
    return onFestiveChange(check)
  }, [])

  useEffect(() => {
    if (!on) return
    document.documentElement.classList.add('ny-garland')
    return () => document.documentElement.classList.remove('ny-garland')
  }, [on])

  useEffect(() => {
    if (!on) return
    let t = 0
    const sync = () => {
      const list = new Set(pickHosts(hosts))
      document.querySelectorAll('.newyear-drift').forEach((svg) => {
        if (!list.has(svg.parentElement)) detach(svg.parentElement)
      })
      ;[...list].forEach((el, i) => paint(el, i % 3))
    }
    const schedule = () => {
      window.clearTimeout(t)
      t = window.setTimeout(sync, 40)
    }
    sync()
    const later = window.setTimeout(sync, 500)
    const ro = new ResizeObserver(schedule)
    ro.observe(document.documentElement)
    const mo = new MutationObserver((records) => {
      if (records.every((r) => [...r.addedNodes, ...r.removedNodes].every((n) => n.classList?.contains('newyear-drift')))) {
        return
      }
      schedule()
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      window.clearTimeout(t)
      window.clearTimeout(later)
      ro.disconnect()
      mo.disconnect()
      document.querySelectorAll('.newyear-drift').forEach((svg) => detach(svg.parentElement))
    }
  }, [on, hosts])

  return (
    <>
      <Garland />
      {on ? (
        <div className="newyear-layer" aria-hidden>
          {FLAKES.map((flake, i) => (
            <span
              key={i}
              className="newyear-flake"
              style={{
                left: `${flake.left}%`,
                fontSize: `${flake.size}px`,
                animationDelay: `${flake.delay}s`,
                animationDuration: `${flake.duration}s, ${flake.sway}s`,
                '--ny-drift': `${flake.drift}px`,
              }}
            >
              {MARKS[flake.kind]}
            </span>
          ))}
        </div>
      ) : null}
    </>
  )
}
