export const NEW_YEAR_BOOT_SCRIPT = `try {
  var nyNow = new Date();
  var nyMonth = nyNow.getMonth() + 1;
  var nyDay = nyNow.getDate();
  var nySeason = (nyMonth === 12 && nyDay >= 1) || (nyMonth === 1 && nyDay <= 15);
  var nyOff = document.cookie.split('; ').indexOf('mp_festive_off=1') !== -1;
  var nyCalm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (nySeason && !nyOff && !nyCalm) document.documentElement.classList.add('ny-garland');
} catch (nyError) {}`
