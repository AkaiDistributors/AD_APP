/* AKAI Hub — motion.
   One authored moment: the 2-second opening (watch turns into place, the name rises under it,
   then the watch glides to its sign-in spot). Everything else is a quick, quiet response to a tap.
   Uses GSAP when it has loaded (the service worker keeps it for offline use) and falls back to
   the browser's own Web Animations, so nothing ever waits on a library. */
(function () {
  "use strict";
  var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var EASE = "cubic-bezier(.16,1,.3,1)";            /* exponential ease-out */
  function G() { return window.gsap || null; }
  function anim(el, frames, opts) {
    if (!el) return null;
    try { return el.animate(frames, Object.assign({ fill: "both", easing: EASE }, opts)); } catch (e) { return null; }
  }
  function after(a, cb) { if (!cb) return; if (a && a.finished) a.finished.then(cb, cb); else setTimeout(cb, 0); }
  function rect(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }

  var M = {
    reduce: reduce,

    /* Opening, part 1 (0–1.6 s): the watch fades up out of the glow while AKAI DISTRIBUTORS rises letter by letter. */
    intro: function (o) {
      var letters = o.letters || [], g = G();
      if (reduce) { [o.watch, o.word, o.tag, o.line].forEach(function (e) { if (e) e.style.opacity = 1; }); return; }
      if (g) {
        var tl = g.timeline({ defaults: { ease: "expo.out" } });
        tl.fromTo(o.halo, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: 1.2 }, 0)
          .fromTo(o.watch, { opacity: 0, scale: .82, y: 24, filter: "blur(14px)" }, { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", duration: 1.1 }, 0.05)
          .fromTo(letters, { opacity: 0, y: 22, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .8, stagger: .028 }, 0.35)
          .fromTo(o.line, { scaleX: 0 }, { scaleX: 1, duration: .7, ease: "power3.inOut" }, 0.95)
          .fromTo(o.tag, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .6 }, 1.1);
        return tl;
      }
      anim(o.halo, [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 1200 });
      anim(o.watch, [{ opacity: 0, transform: "translateY(24px) scale(.82)", filter: "blur(14px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 1100, delay: 50 });
      letters.forEach(function (l, i) { anim(l, [{ opacity: 0, transform: "translateY(22px)", filter: "blur(8px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 800, delay: 350 + i * 28 }); });
      anim(o.line, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 700, delay: 950, easing: "cubic-bezier(.65,0,.35,1)" });
      anim(o.tag, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: 1100 });
    },

    /* Opening, part 2: FLIP the watch and the name from the centre to their sign-in places, then bring in the card. */
    toLogin: function (o, cb) {
      var lock = o.lock, before = { w: rect(o.stage), b: rect(o.brand) };
      lock.classList.remove("intro");
      if (reduce) { if (cb) cb(); return; }
      var now = { w: rect(o.stage), b: rect(o.brand) };
      function inv(a, b) { var s = a.w / b.w; return "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px) scale(" + s + ")"; }
      o.stage.style.transformOrigin = o.brand.style.transformOrigin = "0 0";
      var g = G();
      if (g) {
        function from(a, b) { return { x: a.x - b.x, y: a.y - b.y, scale: a.w / b.w }; }
        var tl = g.timeline({ defaults: { ease: "expo.out", duration: .9 }, onComplete: cb });
        tl.fromTo(o.stage, from(before.w, now.w), { x: 0, y: 0, scale: 1, clearProps: "transform" }, 0)
          .fromTo(o.brand, from(before.b, now.b), { x: 0, y: 0, scale: 1, clearProps: "transform" }, 0)
          .fromTo(o.card, { opacity: 0, y: 26, filter: "blur(10px)" }, { opacity: 1, y: 0, filter: "blur(0px)", clearProps: "filter,transform" }, .18);
        return tl;
      }
      anim(o.stage, [{ transform: inv(before.w, now.w) }, { transform: "none" }], { duration: 900, fill: "none" });
      anim(o.brand, [{ transform: inv(before.b, now.b) }, { transform: "none" }], { duration: 900, fill: "none" });
      after(anim(o.card, [{ opacity: 0, transform: "translateY(26px)", filter: "blur(10px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 900, delay: 180, fill: "none" }), cb);
    },

    /* A covering layer dissolves away (the opening over a signed-in home, or sign-in completing). */
    dissolve: function (el, cb) {
      if (reduce) { if (cb) cb(); return; }
      var g = G();
      if (g) return g.to(el, { opacity: 0, scale: 1.04, filter: "blur(6px)", duration: .55, ease: "power2.in", onComplete: cb });
      after(anim(el, [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: "scale(1.04)", filter: "blur(6px)" }], { duration: 550, easing: "cubic-bezier(.5,0,.75,0)" }), cb);
    },

    /* A layer appears over the page (signing out). */
    cover: function (el, cb) {
      if (reduce) { if (cb) cb(); return; }
      after(anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: "ease-out" }), cb);
    },

    /* Wrong code: the card shakes side to side. */
    shake: function (el) {
      if (reduce || !el) return;
      anim(el, [{ transform: "translateX(0)" }, { transform: "translateX(-12px)" }, { transform: "translateX(10px)" }, { transform: "translateX(-7px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }],
        { duration: 480, easing: "ease-out", fill: "none" });
    },

    /* A tapped row sinks a touch, then the section opens. */
    press: function (el, cb) {
      if (reduce || !el) { if (cb) cb(); return; }
      after(anim(el, [{ transform: "scale(1)" }, { transform: "scale(.975)" }, { transform: "scale(1)" }], { duration: 220, easing: "ease-out", fill: "none" }), cb);
    },

    /* Something new settles into place (an opened section, the switcher sheet, home). */
    settle: function (el) {
      if (reduce || !el) return;
      anim(el, [{ opacity: 0, transform: "translateY(12px) scale(.992)" }, { opacity: 1, transform: "none" }], { duration: 420, fill: "none" });
    }
  };
  window.AKAIMotion = M;
})();
