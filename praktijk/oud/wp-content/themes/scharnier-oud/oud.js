jQuery(function ($) {
  var s = $('#slider > div'), n = 0; s.hide().eq(0).show();
  if (s.length) setInterval(function () { s.eq(n).fadeOut(900); n = (n + 1) % s.length; s.eq(n).fadeIn(900); }, 3500);
  $('#koek button').click(function () { $('#koek').slideUp(); });
});
