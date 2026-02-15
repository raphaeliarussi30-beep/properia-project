"use strict";

/*!
 *
 * Angle - Bootstrap Admin Template
 *
 * Version: 4.8.1
 * Author: @themicon_co
 * Website: http://themicon.co
 * License: https://wrapbootstrap.com/help/licenses
 *
 */
(function ($) {
  'use strict';

  if (typeof $ === 'undefined') {
    throw new Error('This site\'s JavaScript requires jQuery');
  } // cache common elements


  var $win = $(window);
  var $doc = $(document);
  var $body = $('body'); // Site Preloader
  // -----------------------------------

  NProgress.start();
  $('#header').waitForImages(function () {
    NProgress.done();
    $body.addClass('site-loaded');
  }); // Init Writing Mode
  // -----------------------------------
  // Global RTL Flag

  window.modeRTL = false; // get mode from local storage

  modeRTL = !!localStorage.getItem('modeRTL');
  console.log('Site is in ' + (modeRTL ? 'RTL' : 'LTR') + ' mode.'); // Show sticky topbar on scroll
  // -----------------------------------

  var stickyNavScroll;
  var stickySelector = '.navbar-sticky'; // Setup functions based on screen

  if (matchMedia) {
    if (matchMedia('(min-width: 992px), (max-width: 767px)').matches) {
      stickyNavScroll = function stickyNavScroll() {
        var top = document.documentElement && document.documentElement.scrollTop || document.body.scrollTop;
        if (top > 40) $(stickySelector).stop().animate({
          'top': '0'
        });else $(stickySelector).stop().animate({
          'top': '-80'
        });
      };
    }

    if (matchMedia('(min-width: 768px) and (max-width: 991px)').matches) {
      stickyNavScroll = function stickyNavScroll() {
        var top = document.documentElement && document.documentElement.scrollTop || document.body.scrollTop;
        if (top > 40) $(stickySelector).stop().animate({
          'top': '0'
        });else $(stickySelector).stop().animate({
          'top': '-120'
        });
      };
    }
  } // Finally attach to events


  $doc.ready(stickyNavScroll);
  $win.scroll(stickyNavScroll); // Sticky Navigation
  // -----------------------------------

  $(function () {
    var mainNavbar = $('.main-navbar');
    mainNavbar.find('a[href]').not('.external').on('click', function (e) {
      e.preventDefault(); // mark as 'current' for styling

      mainNavbar.find('.current').removeClass('current');
      $(e.target).addClass('current');
      $('html, body').stop().animate({
        scrollTop: Math.round($(this.getAttribute('href')).offset().top) + 'px'
      }, 500);
      $('.navbar-collapse').collapse('hide');
    });
  }); // Smooth Scroll
  // -----------------------------------

  var scrollAnimationTime = 1200,
      scrollAnimationFunc = 'easeInOutExpo',
      $root = $('html, body');
  $(function () {
    $('.scrollto').on('click.smoothscroll', function (event) {
      event.preventDefault();
      var target = this.hash; // console.log($(target).offset().top)

      $root.stop().animate({
        'scrollTop': $(target).offset().top
      }, scrollAnimationTime, scrollAnimationFunc, function () {
        window.location.hash = target;
      });
    });
  }); // Self close navbar on mobile click
  // -----------------------------------

  $(function () {
    var navMain = $("#navbar-main");
    var navToggle = $('.navbar-toggle');
    navMain.on('click', 'a', null, function () {
      if (navToggle.is(':visible')) navMain.collapse('hide');
    });
  }); // Element Animation (AOS)
  // -----------------------------------

  $(AOS.init); // Owl Crousel
  // -----------------------------------

  $(function () {
    $('#feedback-carousel').owlCarousel({
      rtl: window.modeRTL,
      responsiveClass: true,
      responsive: {
        0: {
          items: 1,
          nav: false
        }
      }
    });
    $('#appshots').owlCarousel({
      rtl: window.modeRTL,
      margin: 10,
      responsiveClass: true,
      responsive: {
        0: {
          items: 1,
          nav: false
        },
        500: {
          items: 2,
          nav: false
        },
        1000: {
          items: 4,
          nav: false,
          loop: false
        }
      }
    });
  }); // Vote
  // -----------------------------------
  // var inputOther = $('#vote-input-other');
  // var formVote = $('#form-vote');
  // var formVoteButton = $('#form-vote-button');
  // var radios = $("input[name='projectVote']");
  // var VOTE_API_URL = '//themicon.co/feedback/vote/'
  // // make sure radio is checked when input is focused
  // inputOther.on('focus', function(e) {
  //     radios.filter("[value='Other']").prop('checked', true);
  // });
  // // handle submit action
  // formVote.on('submit', function(e) {
  //     e.preventDefault();
  //     // get selected value
  //     var selected = radios.filter(':checked').val();
  //     // for custom input get value from input instead
  //     if (selected === 'Other') selected = inputOther.val();
  //     if (selected) {
  //         // send value selected to api
  //         $.post(VOTE_API_URL, { voted: selected }).then(
  //             function() {
  //                 formVote.addClass('form-vote-sent');
  //             }
  //         );
  //     } else {
  //         // Shake button to reject voting an empty value
  //         formVoteButton[0].disabled = true;
  //         formVoteButton.addClass('btn-shake');
  //         setTimeout(function() {
  //             formVoteButton.removeClass('btn-shake');
  //             formVoteButton[0].disabled = false;
  //         }, 900);
  //     }
  // });
})(window.jQuery); // Settings Handler
// -----------------------------------


(function ($) {
  'use strict'; // SHOW HIDE SETTINGS

  var settings = $('.settings');
  $('.settings-ctrl').on('click', function () {
    settings.toggleClass('show');
  }); // Load THEME CSS

  var $loaders = $('[data-load-css]');
  $loaders.on('click', function (e) {
    var element = $(this);
    $loaders.removeClass('checked');
    element.addClass('checked');
    if (element.is('a')) e.preventDefault();
    var uri = element.data('loadCss'),
        link;

    if (uri) {
      link = createLink(uri);

      if (!link) {
        $.error('Error creating stylesheet link element.');
      }
    } else {
      $.error('No stylesheet location defined.');
    }
  });

  function createLink(uri) {
    var linkId = 'autoloaded-stylesheet',
        oldLink = $('#' + linkId).attr('id', linkId + '-old');
    $('head').append($('<link/>').attr({
      'id': linkId,
      'rel': 'stylesheet',
      'href': uri
    }));

    if (oldLink.length) {
      oldLink.remove();
    }

    return $('#' + linkId);
  } // SET WRITING MODE


  var stylesCss = $('#stylescss'),
      rtlSwitch = $('#rtlswitch');
  $(function () {
    var uri = modeRTL ? 'css/styles-rtl.css' : 'css/styles.css';
    stylesCss.attr('href', uri);
    rtlSwitch[0].checked = modeRTL;
  });
  rtlSwitch.on('change', function () {
    var isRTL = this.checked;
    if (isRTL) localStorage.setItem('modeRTL', 1);else localStorage.removeItem('modeRTL'); // reload is required to initialize plugins in RTL mode

    window.location.reload();
  });
})(window.jQuery); // END Settings Handler
// -----------------------------------