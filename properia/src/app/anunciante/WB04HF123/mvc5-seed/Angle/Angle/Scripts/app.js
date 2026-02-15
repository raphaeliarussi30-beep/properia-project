"use strict";

function _typeof(obj) { "@babel/helpers - typeof"; if (typeof Symbol === "function" && typeof Symbol.iterator === "symbol") { _typeof = function _typeof(obj) { return typeof obj; }; } else { _typeof = function _typeof(obj) { return obj && typeof Symbol === "function" && obj.constructor === Symbol && obj !== Symbol.prototype ? "symbol" : typeof obj; }; } return _typeof(obj); }

/**
 * This library was created to emulate some jQuery features
 * used in this template only with Javascript and DOM
 * manipulation functions (IE10+).
 * All methods were designed for an adequate and specific use
 * and don't perform a deep validation on the arguments provided.
 *
 * IMPORTANT:
 * ==========
 * It's suggested NOT to use this library extensively unless you
 * understand what each method does. Instead, use only JS or
 * you might even need jQuery.
 */
(function (global, factory) {
  if ((typeof exports === "undefined" ? "undefined" : _typeof(exports)) === 'object') {
    // CommonJS-like
    module.exports = factory();
  } else {
    // Browser
    if (typeof global.jQuery === 'undefined') global.$ = factory();
  }
})(window, function () {
  // HELPERS
  function arrayFrom(obj) {
    return 'length' in obj && obj !== window ? [].slice.call(obj) : [obj];
  }

  function _filter(ctx, fn) {
    return [].filter.call(ctx, fn);
  }

  function map(ctx, fn) {
    return [].map.call(ctx, fn);
  }

  function matches(item, selector) {
    return (Element.prototype.matches || Element.prototype.msMatchesSelector).call(item, selector);
  } // Events handler with simple scoped events support


  var EventHandler = function EventHandler() {
    this.events = {};
  };

  EventHandler.prototype = {
    // event accepts: 'click' or 'click.scope'
    bind: function bind(event, listener, target) {
      var type = event.split('.')[0];
      target.addEventListener(type, listener, false);
      this.events[event] = {
        type: type,
        listener: listener
      };
    },
    unbind: function unbind(event, target) {
      if (event in this.events) {
        target.removeEventListener(this.events[event].type, this.events[event].listener, false);
        delete this.events[event];
      }
    }
  }; // Object Definition

  var Wrap = function Wrap(selector) {
    this.selector = selector;
    return this._setup([]);
  }; // CONSTRUCTOR


  Wrap.Constructor = function (param, attrs) {
    var el = new Wrap(param);
    return el.init(attrs);
  }; // Core methods


  Wrap.prototype = {
    constructor: Wrap,

    /**
     * Initialize the object depending on param type
     * [attrs] only to handle $(htmlString, {attributes})
     */
    init: function init(attrs) {
      // empty object
      if (!this.selector) return this; // selector === string

      if (typeof this.selector === 'string') {
        // if looks like markup, try to create an element
        if (this.selector[0] === '<') {
          var elem = this._setup([this._create(this.selector)]);

          return attrs ? elem.attr(attrs) : elem;
        } else return this._setup(arrayFrom(document.querySelectorAll(this.selector)));
      } // selector === DOMElement


      if (this.selector.nodeType) return this._setup([this.selector]);else // shorthand for DOMReady
        if (typeof this.selector === 'function') return this._setup([document]).ready(this.selector); // Array like objects (e.g. NodeList/HTMLCollection)

      return this._setup(arrayFrom(this.selector));
    },

    /**
     * Creates a DOM element from a string
     * Strictly supports the form: '<tag>' or '<tag/>'
     */
    _create: function _create(str) {
      var nodeName = str.substr(str.indexOf('<') + 1, str.indexOf('>') - 1).replace('/', '');
      return document.createElement(nodeName);
    },

    /** setup properties and array to element set */
    _setup: function _setup(elements) {
      var i = 0;

      for (; i < elements.length; i++) {
        delete this[i];
      } // clean up old set


      this.elements = elements;
      this.length = elements.length;

      for (i = 0; i < elements.length; i++) {
        this[i] = elements[i];
      } // new set


      return this;
    },
    _first: function _first(cb, ret) {
      var f = this.elements[0];
      return f ? cb ? cb.call(this, f) : f : ret;
    },

    /** Common function for class manipulation  */
    _classes: function _classes(method, classname) {
      var cls = classname.split(' ');

      if (cls.length > 1) {
        cls.forEach(this._classes.bind(this, method));
      } else {
        if (method === 'contains') {
          var elem = this._first();

          return elem ? elem.classList.contains(classname) : false;
        }

        return classname === '' ? this : this.each(function (i, item) {
          item.classList[method](classname);
        });
      }
    },

    /**
     * Multi purpose function to set or get a (key, value)
     * If no value, works as a getter for the given key
     * key can be an object in the form {key: value, ...}
     */
    _access: function _access(key, value, fn) {
      if (_typeof(key) === 'object') {
        for (var k in key) {
          this._access(k, key[k], fn);
        }
      } else if (value === undefined) {
        return this._first(function (elem) {
          return fn(elem, key);
        });
      }

      return this.each(function (i, item) {
        fn(item, key, value);
      });
    },
    each: function each(fn, arr) {
      arr = arr ? arr : this.elements;

      for (var i = 0; i < arr.length; i++) {
        if (fn.call(arr[i], i, arr[i]) === false) break;
      }

      return this;
    }
  };
  /** Allows to extend with new methods */

  Wrap.extend = function (methods) {
    Object.keys(methods).forEach(function (m) {
      Wrap.prototype[m] = methods[m];
    });
  }; // DOM READY


  Wrap.extend({
    ready: function ready(fn) {
      if (document.attachEvent ? document.readyState === 'complete' : document.readyState !== 'loading') {
        fn();
      } else {
        document.addEventListener('DOMContentLoaded', fn);
      }

      return this;
    }
  }); // ACCESS

  Wrap.extend({
    /** Get or set a css value */
    css: function css(key, value) {
      var getStyle = function getStyle(e, k) {
        return e.style[k] || getComputedStyle(e)[k];
      };

      return this._access(key, value, function (item, k, val) {
        var unit = typeof val === 'number' ? 'px' : '';
        return val === undefined ? getStyle(item, k) : item.style[k] = val + unit;
      });
    },

    /** Get an attribute or set it */
    attr: function attr(key, value) {
      return this._access(key, value, function (item, k, val) {
        return val === undefined ? item.getAttribute(k) : item.setAttribute(k, val);
      });
    },

    /** Get a property or set it */
    prop: function prop(key, value) {
      return this._access(key, value, function (item, k, val) {
        return val === undefined ? item[k] : item[k] = val;
      });
    },
    position: function position() {
      return this._first(function (elem) {
        return {
          left: elem.offsetLeft,
          top: elem.offsetTop
        };
      });
    },
    scrollTop: function scrollTop(value) {
      return this._access('scrollTop', value, function (item, k, val) {
        return val === undefined ? item[k] : item[k] = val;
      });
    },
    outerHeight: function outerHeight(includeMargin) {
      return this._first(function (elem) {
        var style = getComputedStyle(elem);
        var margins = includeMargin ? parseInt(style.marginTop, 10) + parseInt(style.marginBottom, 10) : 0;
        return elem.offsetHeight + margins;
      });
    },

    /**
     * Find the position of the first element in the set
     * relative to its sibling elements.
     */
    index: function index() {
      return this._first(function (el) {
        return arrayFrom(el.parentNode.children).indexOf(el);
      }, -1);
    }
  }); // LOOKUP

  Wrap.extend({
    children: function children(selector) {
      var childs = [];
      this.each(function (i, item) {
        childs = childs.concat(map(item.children, function (item) {
          return item;
        }));
      });
      return Wrap.Constructor(childs).filter(selector);
    },
    siblings: function siblings() {
      var sibs = [];
      this.each(function (i, item) {
        sibs = sibs.concat(_filter(item.parentNode.children, function (child) {
          return child !== item;
        }));
      });
      return Wrap.Constructor(sibs);
    },

    /** Return the parent of each element in the current set */
    parent: function parent() {
      var par = map(this.elements, function (item) {
        return item.parentNode;
      });
      return Wrap.Constructor(par);
    },

    /** Return ALL parents of each element in the current set */
    parents: function parents(selector) {
      var par = [];
      this.each(function (i, item) {
        for (var p = item.parentElement; p; p = p.parentElement) {
          par.push(p);
        }
      });
      return Wrap.Constructor(par).filter(selector);
    },

    /**
     * Get the descendants of each element in the set, filtered by a selector
     * Selector can't start with ">" (:scope not supported on IE).
     */
    find: function find(selector) {
      var found = [];
      this.each(function (i, item) {
        found = found.concat(map(item.querySelectorAll(
        /*':scope ' + */
        selector), function (fitem) {
          return fitem;
        }));
      });
      return Wrap.Constructor(found);
    },

    /** filter the actual set based on given selector */
    filter: function filter(selector) {
      if (!selector) return this;

      var res = _filter(this.elements, function (item) {
        return matches(item, selector);
      });

      return Wrap.Constructor(res);
    },

    /** Works only with a string selector */
    is: function is(selector) {
      var found = false;
      this.each(function (i, item) {
        return !(found = matches(item, selector));
      });
      return found;
    }
  }); // ELEMENTS

  Wrap.extend({
    /**
     * append current set to given node
     * expects a dom node or set
     * if element is a set, prepends only the first
     */
    appendTo: function appendTo(elem) {
      elem = elem.nodeType ? elem : elem._first();
      return this.each(function (i, item) {
        elem.appendChild(item);
      });
    },

    /**
     * Append a domNode to each element in the set
     * if element is a set, append only the first
     */
    append: function append(elem) {
      elem = elem.nodeType ? elem : elem._first();
      return this.each(function (i, item) {
        item.appendChild(elem);
      });
    },

    /**
     * Insert the current set of elements after the element
     * that matches the given selector in param
     */
    insertAfter: function insertAfter(selector) {
      var target = document.querySelector(selector);
      return this.each(function (i, item) {
        target.parentNode.insertBefore(item, target.nextSibling);
      });
    },

    /**
     * Clones all element in the set
     * returns a new set with the cloned elements
     */
    clone: function clone() {
      var clones = map(this.elements, function (item) {
        return item.cloneNode(true);
      });
      return Wrap.Constructor(clones);
    },

    /** Remove all node in the set from DOM. */
    remove: function remove() {
      this.each(function (i, item) {
        delete item.events;
        delete item.data;
        if (item.parentNode) item.parentNode.removeChild(item);
      });

      this._setup([]);
    }
  }); // DATASETS

  Wrap.extend({
    /**
     * Expected key in camelCase format
     * if value provided save data into element set
     * if not, return data for the first element
     */
    data: function data(key, value) {
      var hasJSON = /^(?:\{[\w\W]*\}|\[[\w\W]*\])$/,
          dataAttr = 'data-' + key.replace(/[A-Z]/g, '-$&').toLowerCase();

      if (value === undefined) {
        return this._first(function (el) {
          if (el.data && el.data[key]) return el.data[key];else {
            var data = el.getAttribute(dataAttr);
            if (data === 'true') return true;
            if (data === 'false') return false;
            if (data === +data + '') return +data;
            if (hasJSON.test(data)) return JSON.parse(data);
            return data;
          }
        });
      } else {
        return this.each(function (i, item) {
          item.data = item.data || {};
          item.data[key] = value;
        });
      }
    }
  }); // EVENTS

  Wrap.extend({
    trigger: function trigger(type) {
      type = type.split('.')[0]; // ignore namespace

      var event = document.createEvent('HTMLEvents');
      event.initEvent(type, true, false);
      return this.each(function (i, item) {
        item.dispatchEvent(event);
      });
    },
    blur: function blur() {
      return this.trigger('blur');
    },
    focus: function focus() {
      return this.trigger('focus');
    },
    on: function on(event, callback) {
      return this.each(function (i, item) {
        if (!item.events) item.events = new EventHandler();
        event.split(' ').forEach(function (ev) {
          item.events.bind(ev, callback, item);
        });
      });
    },
    off: function off(event) {
      return this.each(function (i, item) {
        if (item.events) {
          item.events.unbind(event, item);
          delete item.events;
        }
      });
    }
  }); // CLASSES

  Wrap.extend({
    toggleClass: function toggleClass(classname) {
      return this._classes('toggle', classname);
    },
    addClass: function addClass(classname) {
      return this._classes('add', classname);
    },
    removeClass: function removeClass(classname) {
      return this._classes('remove', classname);
    },
    hasClass: function hasClass(classname) {
      return this._classes('contains', classname);
    }
  });
  /**
   * Some basic features in this template relies on Bootstrap
   * plugins, like Collapse, Dropdown and Tab.
   * Below code emulates plugins behavior by toggling classes
   * from elements to allow a minimum interaction without animation.
   * - Only Collapse is required which is used by the sidebar.
   * - Tab and Dropdown are optional features.
   */
  // Emulate jQuery symbol to simplify usage

  var $ = Wrap.Constructor; // Emulates Collapse plugin

  Wrap.extend({
    collapse: function collapse(action) {
      return this.each(function (i, item) {
        var $item = $(item).trigger(action + '.bs.collapse');
        if (action === 'toggle') $item.collapse($item.hasClass('show') ? 'hide' : 'show');else $item[action === 'show' ? 'addClass' : 'removeClass']('show');
      });
    }
  }); // Initializations

  $('[data-toggle]').on('click', function (e) {
    var target = $(e.currentTarget);
    if (target.is('a')) e.preventDefault();

    switch (target.data('toggle')) {
      case 'collapse':
        $(target.attr('href')).collapse('toggle');
        break;

      case 'tab':
        target.parent().parent().find('.active').removeClass('active');
        target.addClass('active');
        var tabPane = $(target.attr('href'));
        tabPane.siblings().removeClass('active show');
        tabPane.addClass('active show');
        break;

      case 'dropdown':
        var dd = target.parent().toggleClass('show');
        dd.find('.dropdown-menu').toggleClass('show');
        break;

      default:
        break;
    }
  });
  return Wrap.Constructor;
});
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


(function () {
  'use strict';

  $(function () {
    // Restore body classes
    // -----------------------------------
    var $body = $('body');
    new StateToggler().restoreState($body); // enable settings toggle after restore

    $('#chk-fixed').prop('checked', $body.hasClass('layout-fixed'));
    $('#chk-collapsed').prop('checked', $body.hasClass('aside-collapsed'));
    $('#chk-collapsed-text').prop('checked', $body.hasClass('aside-collapsed-text'));
    $('#chk-boxed').prop('checked', $body.hasClass('layout-boxed'));
    $('#chk-float').prop('checked', $body.hasClass('aside-float'));
    $('#chk-hover').prop('checked', $body.hasClass('aside-hover')); // When ready display the offsidebar

    $('.offsidebar.d-none').removeClass('d-none');
  }); // doc ready
})(); // Start Bootstrap JS
// -----------------------------------


(function () {
  'use strict';

  $(initBootstrap);

  function initBootstrap() {
    // necessary check at least til BS doesn't require jQuery
    if (!$.fn || !$.fn.tooltip || !$.fn.popover) return; // POPOVER
    // -----------------------------------

    $('[data-toggle="popover"]').popover(); // TOOLTIP
    // -----------------------------------

    $('[data-toggle="tooltip"]').tooltip({
      container: 'body'
    }); // DROPDOWN INPUTS
    // -----------------------------------

    $('.dropdown input').on('click focus', function (event) {
      event.stopPropagation();
    });
  }
})(); // Module: card-tools
// -----------------------------------


(function () {
  'use strict';

  $(initCardDismiss);
  $(initCardCollapse);
  $(initCardRefresh);
  /**
   * Helper function to find the closest
   * ascending .card element
   */

  function getCardParent(item) {
    var el = item.parentElement;

    while (el && !el.classList.contains('card')) {
      el = el.parentElement;
    }

    return el;
  }
  /**
   * Helper to trigger custom event
   */


  function triggerEvent(type, item, data) {
    var ev;

    if (typeof CustomEvent === 'function') {
      ev = new CustomEvent(type, {
        detail: data
      });
    } else {
      ev = document.createEvent('CustomEvent');
      ev.initCustomEvent(type, true, false, data);
    }

    item.dispatchEvent(ev);
  }
  /**
   * Dismiss cards
   * [data-tool="card-dismiss"]
   */


  function initCardDismiss() {
    var cardtoolSelector = '[data-tool="card-dismiss"]';
    var cardList = [].slice.call(document.querySelectorAll(cardtoolSelector));
    cardList.forEach(function (item) {
      new CardDismiss(item);
    });

    function CardDismiss(item) {
      var EVENT_REMOVE = 'card.remove';
      var EVENT_REMOVED = 'card.removed';
      this.item = item;
      this.cardParent = getCardParent(this.item);
      this.removing = false; // prevents double execution

      this.clickHandler = function (e) {
        if (this.removing) return;
        this.removing = true; // pass callbacks via event.detail to confirm/cancel the removal

        triggerEvent(EVENT_REMOVE, this.cardParent, {
          confirm: this.confirm.bind(this),
          cancel: this.cancel.bind(this)
        });
      };

      this.confirm = function () {
        this.animate(this.cardParent, function () {
          triggerEvent(EVENT_REMOVED, this.cardParent);
          this.remove(this.cardParent);
        });
      };

      this.cancel = function () {
        this.removing = false;
      };

      this.animate = function (item, cb) {
        if ('onanimationend' in window) {
          // animation supported
          item.addEventListener('animationend', cb.bind(this));
          item.className += ' animated bounceOut'; // requires animate.css
        } else cb.call(this); // no animation, just remove

      };

      this.remove = function (item) {
        item.parentNode.removeChild(item);
      }; // attach listener


      item.addEventListener('click', this.clickHandler.bind(this), false);
    }
  }
  /**
   * Collapsed cards
   * [data-tool="card-collapse"]
   * [data-start-collapsed]
   */


  function initCardCollapse() {
    var cardtoolSelector = '[data-tool="card-collapse"]';
    var cardList = [].slice.call(document.querySelectorAll(cardtoolSelector));
    cardList.forEach(function (item) {
      var initialState = item.hasAttribute('data-start-collapsed');
      new CardCollapse(item, initialState);
    });

    function CardCollapse(item, startCollapsed) {
      var EVENT_SHOW = 'card.collapse.show';
      var EVENT_HIDE = 'card.collapse.hide';
      this.state = true; // true -> show / false -> hide

      this.item = item;
      this.cardParent = getCardParent(this.item);
      this.wrapper = this.cardParent.querySelector('.card-wrapper');

      this.toggleCollapse = function (action) {
        triggerEvent(action ? EVENT_SHOW : EVENT_HIDE, this.cardParent);
        this.wrapper.style.maxHeight = (action ? this.wrapper.scrollHeight : 0) + 'px';
        this.state = action;
        this.updateIcon(action);
      };

      this.updateIcon = function (action) {
        this.item.firstElementChild.className = action ? 'fa fa-minus' : 'fa fa-plus';
      };

      this.clickHandler = function () {
        this.toggleCollapse(!this.state);
      };

      this.initStyles = function () {
        this.wrapper.style.maxHeight = this.wrapper.scrollHeight + 'px';
        this.wrapper.style.transition = 'max-height 0.5s';
        this.wrapper.style.overflow = 'hidden';
      }; // prepare styles for collapse animation


      this.initStyles(); // set initial state if provided

      if (startCollapsed) {
        this.toggleCollapse(false);
      } // attach listener


      this.item.addEventListener('click', this.clickHandler.bind(this), false);
    }
  }
  /**
   * Refresh cards
   * [data-tool="card-refresh"]
   * [data-spinner="standard"]
   */


  function initCardRefresh() {
    var cardtoolSelector = '[data-tool="card-refresh"]';
    var cardList = [].slice.call(document.querySelectorAll(cardtoolSelector));
    cardList.forEach(function (item) {
      new CardRefresh(item);
    });

    function CardRefresh(item) {
      var EVENT_REFRESH = 'card.refresh';
      var WHIRL_CLASS = 'whirl';
      var DEFAULT_SPINNER = 'standard';
      this.item = item;
      this.cardParent = getCardParent(this.item);
      this.spinner = ((this.item.dataset || {}).spinner || DEFAULT_SPINNER).split(' '); // support space separated classes

      this.refresh = function (e) {
        var card = this.cardParent; // start showing the spinner

        this.showSpinner(card, this.spinner); // attach as public method

        card.removeSpinner = this.removeSpinner.bind(this); // Trigger the event and send the card

        triggerEvent(EVENT_REFRESH, card, {
          card: card
        });
      };

      this.showSpinner = function (card, spinner) {
        card.classList.add(WHIRL_CLASS);
        spinner.forEach(function (s) {
          card.classList.add(s);
        });
      };

      this.removeSpinner = function () {
        this.cardParent.classList.remove(WHIRL_CLASS);
      }; // attach listener


      this.item.addEventListener('click', this.refresh.bind(this), false);
    }
  }
})(); // GLOBAL CONSTANTS
// -----------------------------------


(function () {
  window.APP_COLORS = {
    'primary': '#5d9cec',
    'success': '#27c24c',
    'info': '#23b7e5',
    'warning': '#ff902b',
    'danger': '#f05050',
    'inverse': '#131e26',
    'green': '#37bc9b',
    'pink': '#f532e5',
    'purple': '#7266ba',
    'dark': '#3a3f51',
    'yellow': '#fad732',
    'gray-darker': '#232735',
    'gray-dark': '#3a3f51',
    'gray': '#dde6e9',
    'gray-light': '#e4eaec',
    'gray-lighter': '#edf1f2'
  };
  window.APP_MEDIAQUERY = {
    'desktopLG': 1200,
    'desktop': 992,
    'tablet': 768,
    'mobile': 480
  };
})(); // FULLSCREEN
// -----------------------------------


(function () {
  'use strict';

  $(initScreenFull);

  function initScreenFull() {
    if (typeof screenfull === 'undefined') return;
    var $doc = $(document);
    var $fsToggler = $('[data-toggle-fullscreen]'); // Not supported under IE

    var ua = window.navigator.userAgent;

    if (ua.indexOf("MSIE ") > 0 || !!ua.match(/Trident.*rv\:11\./)) {
      $fsToggler.addClass('d-none'); // hide element

      return; // and abort
    }

    $fsToggler.on('click', function (e) {
      e.preventDefault();

      if (screenfull.enabled) {
        screenfull.toggle(); // Switch icon indicator

        toggleFSIcon($fsToggler);
      } else {
        console.log('Fullscreen not enabled');
      }
    });
    if (screenfull.raw && screenfull.raw.fullscreenchange) $doc.on(screenfull.raw.fullscreenchange, function () {
      toggleFSIcon($fsToggler);
    });

    function toggleFSIcon($element) {
      if (screenfull.isFullscreen) $element.children('em').removeClass('fa-expand').addClass('fa-compress');else $element.children('em').removeClass('fa-compress').addClass('fa-expand');
    }
  }
})(); // LOAD CUSTOM CSS
// -----------------------------------


(function () {
  'use strict';

  $(initLoadCSS);

  function initLoadCSS() {
    $('[data-load-css]').on('click', function (e) {
      var element = $(this);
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
  }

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
  }
})(); // TRANSLATION
// -----------------------------------


(function () {
  'use strict';

  $(initTranslation);
  var pathPrefix = '/Content/i18n'; // folder of json files

  var STORAGEKEY = 'jq-appLang';
  var savedLanguage = Storages.localStorage.get(STORAGEKEY);

  function initTranslation() {
    i18next.use(i18nextXHRBackend) // .use(LanguageDetector)
    .init({
      fallbackLng: savedLanguage || 'en',
      backend: {
        loadPath: pathPrefix + '/{{ns}}-{{lng}}.json'
      },
      ns: ['site'],
      defaultNS: 'site',
      debug: false
    }, function (err, t) {
      // initialize elements
      applyTranlations(); // listen to language changes

      attachChangeListener();
    });

    function applyTranlations() {
      var list = [].slice.call(document.querySelectorAll('[data-localize]'));
      list.forEach(function (item) {
        var key = item.getAttribute('data-localize');
        if (i18next.exists(key)) item.innerHTML = i18next.t(key);
      });
    }

    function attachChangeListener() {
      var list = [].slice.call(document.querySelectorAll('[data-set-lang]'));
      list.forEach(function (item) {
        item.addEventListener('click', function (e) {
          if (e.target.tagName === 'A') e.preventDefault();
          var lang = item.getAttribute('data-set-lang');

          if (lang) {
            i18next.changeLanguage(lang, function (err) {
              if (err) console.log(err);else {
                applyTranlations();
                Storages.localStorage.set(STORAGEKEY, lang);
              }
            });
          }

          activateDropdown(item);
        });
      });
    }

    function activateDropdown(item) {
      if (item.classList.contains('dropdown-item')) {
        item.parentElement.previousElementSibling.innerHTML = item.innerHTML;
      }
    }
  }
})(); // NAVBAR SEARCH
// -----------------------------------


(function () {
  'use strict';

  $(initNavbarSearch);

  function initNavbarSearch() {
    var navSearch = new navbarSearchInput(); // Open search input

    var $searchOpen = $('[data-search-open]');
    $searchOpen.on('click', function (e) {
      e.stopPropagation();
    }).on('click', navSearch.toggle); // Close search input

    var $searchDismiss = $('[data-search-dismiss]');
    var inputSelector = '.navbar-form input[type="text"]';
    $(inputSelector).on('click', function (e) {
      e.stopPropagation();
    }).on('keyup', function (e) {
      if (e.keyCode == 27) // ESC
        navSearch.dismiss();
    }); // click anywhere closes the search

    $(document).on('click', navSearch.dismiss); // dismissable options

    $searchDismiss.on('click', function (e) {
      e.stopPropagation();
    }).on('click', navSearch.dismiss);
  }

  var navbarSearchInput = function navbarSearchInput() {
    var navbarFormSelector = 'form.navbar-form';
    return {
      toggle: function toggle() {
        var navbarForm = $(navbarFormSelector);
        navbarForm.toggleClass('open');
        var isOpen = navbarForm.hasClass('open');
        navbarForm.find('input')[isOpen ? 'focus' : 'blur']();
      },
      dismiss: function dismiss() {
        $(navbarFormSelector).removeClass('open') // Close control
        .find('input[type="text"]').blur() // remove focus
        // .val('')                    // Empty input
        ;
      }
    };
  };
})(); // NOW TIMER
// -----------------------------------


(function () {
  'use strict';

  $(initNowTimer);

  function initNowTimer() {
    if (typeof moment === 'undefined') return;
    $('[data-now]').each(function () {
      var element = $(this),
          format = element.data('format');

      function updateTime() {
        var dt = moment(new Date()).format(format);
        element.text(dt);
      }

      updateTime();
      setInterval(updateTime, 1000);
    });
  }
})(); // Toggle RTL mode for demo
// -----------------------------------


(function () {
  'use strict';

  $(initRTL);

  function initRTL() {
    var maincss = $('#maincss');
    var bscss = $('#bscss');
    $('#chk-rtl').on('change', function () {
      // app rtl check
      maincss.attr('href', this.checked ? '/Content/css/app-rtl.css' : '/Content/css/app.css'); // bootstrap rtl check

      bscss.attr('href', this.checked ? '/Content/css/bootstrap-rtl.css' : '/Content/css/bootstrap.css');
    });
  }
})(); // SIDEBAR
// -----------------------------------


(function () {
  'use strict';

  $(initSidebar);
  var $html;
  var $body;
  var $sidebar;

  function initSidebar() {
    $html = $('html');
    $body = $('body');
    $sidebar = $('.sidebar'); // AUTOCOLLAPSE ITEMS
    // -----------------------------------

    var sidebarCollapse = $sidebar.find('.collapse');
    sidebarCollapse.on('show.bs.collapse', function (event) {
      event.stopPropagation();
      if ($(this).parents('.collapse').length === 0) sidebarCollapse.filter('.show').collapse('hide');
    }); // SIDEBAR ACTIVE STATE
    // -----------------------------------
    // Find current active item

    var currentItem = $('.sidebar .active').parents('li'); // hover mode don't try to expand active collapse

    if (!useAsideHover()) currentItem.addClass('active') // activate the parent
    .children('.collapse') // find the collapse
    .collapse('show'); // and show it
    // remove this if you use only collapsible sidebar items

    $sidebar.find('li > a + ul').on('show.bs.collapse', function (e) {
      if (useAsideHover()) e.preventDefault();
    }); // SIDEBAR COLLAPSED ITEM HANDLER
    // -----------------------------------

    var eventName = isTouch() ? 'click' : 'mouseenter';
    var subNav = $();
    $sidebar.find('.sidebar-nav > li').on(eventName, function (e) {
      if (isSidebarCollapsed() || useAsideHover()) {
        subNav.trigger('mouseleave');
        subNav = toggleMenuItem($(this)); // Used to detect click and touch events outside the sidebar

        sidebarAddBackdrop();
      }
    });
    var sidebarAnyclickClose = $sidebar.data('sidebarAnyclickClose'); // Allows to close

    if (typeof sidebarAnyclickClose !== 'undefined') {
      $('.wrapper').on('click.sidebar', function (e) {
        // don't check if sidebar not visible
        if (!$body.hasClass('aside-toggled')) return;
        var $target = $(e.target);

        if (!$target.parents('.aside-container').length && // if not child of sidebar
        !$target.is('#user-block-toggle') && // user block toggle anchor
        !$target.parent().is('#user-block-toggle') // user block toggle icon
        ) {
            $body.removeClass('aside-toggled');
          }
      });
    }
  }

  function sidebarAddBackdrop() {
    var $backdrop = $('<div/>', {
      'class': 'sideabr-backdrop'
    });
    $backdrop.insertAfter('.aside-container').on("click mouseenter", function () {
      removeFloatingNav();
    });
  } // Open the collapse sidebar submenu items when on touch devices
  // - desktop only opens on hover


  function toggleTouchItem($element) {
    $element.siblings('li').removeClass('open');
    $element.toggleClass('open');
  } // Handles hover to open items under collapsed menu
  // -----------------------------------


  function toggleMenuItem($listItem) {
    removeFloatingNav();
    var ul = $listItem.children('ul');
    if (!ul.length) return $();

    if ($listItem.hasClass('open')) {
      toggleTouchItem($listItem);
      return $();
    }

    var $aside = $('.aside-container');
    var $asideInner = $('.aside-inner'); // for top offset calculation
    // float aside uses extra padding on aside

    var mar = parseInt($asideInner.css('padding-top'), 0) + parseInt($aside.css('padding-top'), 0);
    var subNav = ul.clone().appendTo($aside);
    toggleTouchItem($listItem);
    var itemTop = $listItem.position().top + mar - $sidebar.scrollTop();
    var vwHeight = document.body.clientHeight;
    subNav.addClass('nav-floating').css({
      position: isFixed() ? 'fixed' : 'absolute',
      top: itemTop,
      bottom: subNav.outerHeight(true) + itemTop > vwHeight ? 0 : 'auto'
    });
    subNav.on('mouseleave', function () {
      toggleTouchItem($listItem);
      subNav.remove();
    });
    return subNav;
  }

  function removeFloatingNav() {
    $('.sidebar-subnav.nav-floating').remove();
    $('.sideabr-backdrop').remove();
    $('.sidebar li.open').removeClass('open');
  }

  function isTouch() {
    return $html.hasClass('touch');
  }

  function isSidebarCollapsed() {
    return $body.hasClass('aside-collapsed') || $body.hasClass('aside-collapsed-text');
  }

  function isSidebarToggled() {
    return $body.hasClass('aside-toggled');
  }

  function isMobile() {
    return document.body.clientWidth < APP_MEDIAQUERY.tablet;
  }

  function isFixed() {
    return $body.hasClass('layout-fixed');
  }

  function useAsideHover() {
    return $body.hasClass('aside-hover');
  }
})(); // SLIMSCROLL
// -----------------------------------


(function () {
  'use strict';

  $(initSlimsSroll);

  function initSlimsSroll() {
    if (!$.fn || !$.fn.slimScroll) return;
    $('[data-scrollable]').each(function () {
      var element = $(this),
          defaultHeight = 250;
      element.slimScroll({
        height: element.data('height') || defaultHeight
      });
    });
  }
})(); // Table Check All
// -----------------------------------


(function () {
  'use strict';

  $(initTableCheckAll);

  function initTableCheckAll() {
    $('[data-check-all]').on('change', function () {
      var $this = $(this),
          index = $this.index() + 1,
          checkbox = $this.find('input[type="checkbox"]'),
          table = $this.parents('table'); // Make sure to affect only the correct checkbox column

      table.find('tbody > tr > td:nth-child(' + index + ') input[type="checkbox"]').prop('checked', checkbox[0].checked);
    });
  }
})(); // TOGGLE STATE
// -----------------------------------


(function () {
  'use strict';

  $(initToggleState);

  function initToggleState() {
    var $body = $('body');
    var toggle = new StateToggler();
    $('[data-toggle-state]').on('click', function (e) {
      // e.preventDefault();
      e.stopPropagation();
      var element = $(this),
          classname = element.data('toggleState'),
          target = element.data('target'),
          noPersist = element.attr('data-no-persist') !== undefined; // Specify a target selector to toggle classname
      // use body by default

      var $target = target ? $(target) : $body;

      if (classname) {
        if ($target.hasClass(classname)) {
          $target.removeClass(classname);
          if (!noPersist) toggle.removeState(classname);
        } else {
          $target.addClass(classname);
          if (!noPersist) toggle.addState(classname);
        }
      } // some elements may need this when toggled class change the content size


      if (typeof Event === 'function') {
        // modern browsers
        window.dispatchEvent(new Event('resize'));
      } else {
        // old browsers and IE
        var resizeEvent = window.document.createEvent('UIEvents');
        resizeEvent.initUIEvent('resize', true, false, window, 0);
        window.dispatchEvent(resizeEvent);
      }
    });
  } // Handle states to/from localstorage


  var StateToggler = function StateToggler() {
    var STORAGE_KEY_NAME = 'jq-toggleState';
    /** Add a state to the browser storage to be restored later */

    this.addState = function (classname) {
      var data = Storages.localStorage.get(STORAGE_KEY_NAME);
      if (data instanceof Array) data.push(classname);else data = [classname];
      Storages.localStorage.set(STORAGE_KEY_NAME, data);
    };
    /** Remove a state from the browser storage */


    this.removeState = function (classname) {
      var data = Storages.localStorage.get(STORAGE_KEY_NAME);

      if (data) {
        var index = data.indexOf(classname);
        if (index !== -1) data.splice(index, 1);
        Storages.localStorage.set(STORAGE_KEY_NAME, data);
      }
    };
    /** Load the state string and restore the classlist */


    this.restoreState = function ($elem) {
      var data = Storages.localStorage.get(STORAGE_KEY_NAME);
      if (data instanceof Array) $elem.addClass(data.join(' '));
    };
  };

  window.StateToggler = StateToggler;
})();
/**=========================================================
 * Module: trigger-resize.js
 * Triggers a window resize event from any element
 =========================================================*/


(function () {
  'use strict';

  $(initTriggerResize);

  function initTriggerResize() {
    var element = $('[data-trigger-resize]');
    var value = element.data('triggerResize');
    element.on('click', function () {
      setTimeout(function () {
        // all IE friendly dispatchEvent
        var evt = document.createEvent('UIEvents');
        evt.initUIEvent('resize', true, false, window, 0);
        window.dispatchEvent(evt); // modern dispatchEvent way
        // window.dispatchEvent(new Event('resize'));
      }, value || 300);
    });
  }
})(); // Custom Code
// -----------------------------------


(function () {
  'use strict';

  $(initCustom);

  function initCustom() {// custom code
  }
})();
//# sourceMappingURL=data:application/json;charset=utf8;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbIndyYXBwZXIuanMiLCJhcHAuaW5pdC5qcyIsImNvbW1vbi9ib290c3RyYXAtc3RhcnQuanMiLCJjb21tb24vY2FyZC10b29scy5qcyIsImNvbW1vbi9jb25zdGFudHMuanMiLCJjb21tb24vZnVsbHNjcmVlbi5qcyIsImNvbW1vbi9sb2FkLWNzcy5qcyIsImNvbW1vbi9sb2NhbGl6ZS5qcyIsImNvbW1vbi9uYXZiYXItc2VhcmNoLmpzIiwiY29tbW9uL25vdy5qcyIsImNvbW1vbi9ydGwuanMiLCJjb21tb24vc2lkZWJhci5qcyIsImNvbW1vbi9zbGltc2Nyb2xsLmpzIiwiY29tbW9uL3RhYmxlLWNoZWNrYWxsLmpzIiwiY29tbW9uL3RvZ2dsZS1zdGF0ZS5qcyIsImNvbW1vbi90cmlnZ2VyLXJlc2l6ZS5qcyIsImN1c3RvbS5qcyJdLCJuYW1lcyI6WyJnbG9iYWwiLCJmYWN0b3J5IiwiZXhwb3J0cyIsIm1vZHVsZSIsImpRdWVyeSIsIiQiLCJ3aW5kb3ciLCJhcnJheUZyb20iLCJvYmoiLCJzbGljZSIsImNhbGwiLCJmaWx0ZXIiLCJjdHgiLCJmbiIsIm1hcCIsIm1hdGNoZXMiLCJpdGVtIiwic2VsZWN0b3IiLCJFbGVtZW50IiwicHJvdG90eXBlIiwibXNNYXRjaGVzU2VsZWN0b3IiLCJFdmVudEhhbmRsZXIiLCJldmVudHMiLCJiaW5kIiwiZXZlbnQiLCJsaXN0ZW5lciIsInRhcmdldCIsInR5cGUiLCJzcGxpdCIsImFkZEV2ZW50TGlzdGVuZXIiLCJ1bmJpbmQiLCJyZW1vdmVFdmVudExpc3RlbmVyIiwiV3JhcCIsIl9zZXR1cCIsIkNvbnN0cnVjdG9yIiwicGFyYW0iLCJhdHRycyIsImVsIiwiaW5pdCIsImNvbnN0cnVjdG9yIiwiZWxlbSIsIl9jcmVhdGUiLCJhdHRyIiwiZG9jdW1lbnQiLCJxdWVyeVNlbGVjdG9yQWxsIiwibm9kZVR5cGUiLCJyZWFkeSIsInN0ciIsIm5vZGVOYW1lIiwic3Vic3RyIiwiaW5kZXhPZiIsInJlcGxhY2UiLCJjcmVhdGVFbGVtZW50IiwiZWxlbWVudHMiLCJpIiwibGVuZ3RoIiwiX2ZpcnN0IiwiY2IiLCJyZXQiLCJmIiwiX2NsYXNzZXMiLCJtZXRob2QiLCJjbGFzc25hbWUiLCJjbHMiLCJmb3JFYWNoIiwiY2xhc3NMaXN0IiwiY29udGFpbnMiLCJlYWNoIiwiX2FjY2VzcyIsImtleSIsInZhbHVlIiwiayIsInVuZGVmaW5lZCIsImFyciIsImV4dGVuZCIsIm1ldGhvZHMiLCJPYmplY3QiLCJrZXlzIiwibSIsImF0dGFjaEV2ZW50IiwicmVhZHlTdGF0ZSIsImNzcyIsImdldFN0eWxlIiwiZSIsInN0eWxlIiwiZ2V0Q29tcHV0ZWRTdHlsZSIsInZhbCIsInVuaXQiLCJnZXRBdHRyaWJ1dGUiLCJzZXRBdHRyaWJ1dGUiLCJwcm9wIiwicG9zaXRpb24iLCJsZWZ0Iiwib2Zmc2V0TGVmdCIsInRvcCIsIm9mZnNldFRvcCIsInNjcm9sbFRvcCIsIm91dGVySGVpZ2h0IiwiaW5jbHVkZU1hcmdpbiIsIm1hcmdpbnMiLCJwYXJzZUludCIsIm1hcmdpblRvcCIsIm1hcmdpbkJvdHRvbSIsIm9mZnNldEhlaWdodCIsImluZGV4IiwicGFyZW50Tm9kZSIsImNoaWxkcmVuIiwiY2hpbGRzIiwiY29uY2F0Iiwic2libGluZ3MiLCJzaWJzIiwiY2hpbGQiLCJwYXJlbnQiLCJwYXIiLCJwYXJlbnRzIiwicCIsInBhcmVudEVsZW1lbnQiLCJwdXNoIiwiZmluZCIsImZvdW5kIiwiZml0ZW0iLCJyZXMiLCJpcyIsImFwcGVuZFRvIiwiYXBwZW5kQ2hpbGQiLCJhcHBlbmQiLCJpbnNlcnRBZnRlciIsInF1ZXJ5U2VsZWN0b3IiLCJpbnNlcnRCZWZvcmUiLCJuZXh0U2libGluZyIsImNsb25lIiwiY2xvbmVzIiwiY2xvbmVOb2RlIiwicmVtb3ZlIiwiZGF0YSIsInJlbW92ZUNoaWxkIiwiaGFzSlNPTiIsImRhdGFBdHRyIiwidG9Mb3dlckNhc2UiLCJ0ZXN0IiwiSlNPTiIsInBhcnNlIiwidHJpZ2dlciIsImNyZWF0ZUV2ZW50IiwiaW5pdEV2ZW50IiwiZGlzcGF0Y2hFdmVudCIsImJsdXIiLCJmb2N1cyIsIm9uIiwiY2FsbGJhY2siLCJldiIsIm9mZiIsInRvZ2dsZUNsYXNzIiwiYWRkQ2xhc3MiLCJyZW1vdmVDbGFzcyIsImhhc0NsYXNzIiwiY29sbGFwc2UiLCJhY3Rpb24iLCIkaXRlbSIsImN1cnJlbnRUYXJnZXQiLCJwcmV2ZW50RGVmYXVsdCIsInRhYlBhbmUiLCJkZCIsIiRib2R5IiwiU3RhdGVUb2dnbGVyIiwicmVzdG9yZVN0YXRlIiwiaW5pdEJvb3RzdHJhcCIsInRvb2x0aXAiLCJwb3BvdmVyIiwiY29udGFpbmVyIiwic3RvcFByb3BhZ2F0aW9uIiwiaW5pdENhcmREaXNtaXNzIiwiaW5pdENhcmRDb2xsYXBzZSIsImluaXRDYXJkUmVmcmVzaCIsImdldENhcmRQYXJlbnQiLCJ0cmlnZ2VyRXZlbnQiLCJDdXN0b21FdmVudCIsImRldGFpbCIsImluaXRDdXN0b21FdmVudCIsImNhcmR0b29sU2VsZWN0b3IiLCJjYXJkTGlzdCIsIkNhcmREaXNtaXNzIiwiRVZFTlRfUkVNT1ZFIiwiRVZFTlRfUkVNT1ZFRCIsImNhcmRQYXJlbnQiLCJyZW1vdmluZyIsImNsaWNrSGFuZGxlciIsImNvbmZpcm0iLCJjYW5jZWwiLCJhbmltYXRlIiwiY2xhc3NOYW1lIiwiaW5pdGlhbFN0YXRlIiwiaGFzQXR0cmlidXRlIiwiQ2FyZENvbGxhcHNlIiwic3RhcnRDb2xsYXBzZWQiLCJFVkVOVF9TSE9XIiwiRVZFTlRfSElERSIsInN0YXRlIiwid3JhcHBlciIsInRvZ2dsZUNvbGxhcHNlIiwibWF4SGVpZ2h0Iiwic2Nyb2xsSGVpZ2h0IiwidXBkYXRlSWNvbiIsImZpcnN0RWxlbWVudENoaWxkIiwiaW5pdFN0eWxlcyIsInRyYW5zaXRpb24iLCJvdmVyZmxvdyIsIkNhcmRSZWZyZXNoIiwiRVZFTlRfUkVGUkVTSCIsIldISVJMX0NMQVNTIiwiREVGQVVMVF9TUElOTkVSIiwic3Bpbm5lciIsImRhdGFzZXQiLCJyZWZyZXNoIiwiY2FyZCIsInNob3dTcGlubmVyIiwicmVtb3ZlU3Bpbm5lciIsImFkZCIsInMiLCJBUFBfQ09MT1JTIiwiQVBQX01FRElBUVVFUlkiLCJpbml0U2NyZWVuRnVsbCIsInNjcmVlbmZ1bGwiLCIkZG9jIiwiJGZzVG9nZ2xlciIsInVhIiwibmF2aWdhdG9yIiwidXNlckFnZW50IiwibWF0Y2giLCJlbmFibGVkIiwidG9nZ2xlIiwidG9nZ2xlRlNJY29uIiwiY29uc29sZSIsImxvZyIsInJhdyIsImZ1bGxzY3JlZW5jaGFuZ2UiLCIkZWxlbWVudCIsImlzRnVsbHNjcmVlbiIsImluaXRMb2FkQ1NTIiwiZWxlbWVudCIsInVyaSIsImxpbmsiLCJjcmVhdGVMaW5rIiwiZXJyb3IiLCJsaW5rSWQiLCJvbGRMaW5rIiwiaW5pdFRyYW5zbGF0aW9uIiwicGF0aFByZWZpeCIsIlNUT1JBR0VLRVkiLCJzYXZlZExhbmd1YWdlIiwiU3RvcmFnZXMiLCJsb2NhbFN0b3JhZ2UiLCJnZXQiLCJpMThuZXh0IiwidXNlIiwiaTE4bmV4dFhIUkJhY2tlbmQiLCJmYWxsYmFja0xuZyIsImJhY2tlbmQiLCJsb2FkUGF0aCIsIm5zIiwiZGVmYXVsdE5TIiwiZGVidWciLCJlcnIiLCJ0IiwiYXBwbHlUcmFubGF0aW9ucyIsImF0dGFjaENoYW5nZUxpc3RlbmVyIiwibGlzdCIsImV4aXN0cyIsImlubmVySFRNTCIsInRhZ05hbWUiLCJsYW5nIiwiY2hhbmdlTGFuZ3VhZ2UiLCJzZXQiLCJhY3RpdmF0ZURyb3Bkb3duIiwicHJldmlvdXNFbGVtZW50U2libGluZyIsImluaXROYXZiYXJTZWFyY2giLCJuYXZTZWFyY2giLCJuYXZiYXJTZWFyY2hJbnB1dCIsIiRzZWFyY2hPcGVuIiwiJHNlYXJjaERpc21pc3MiLCJpbnB1dFNlbGVjdG9yIiwia2V5Q29kZSIsImRpc21pc3MiLCJuYXZiYXJGb3JtU2VsZWN0b3IiLCJuYXZiYXJGb3JtIiwiaXNPcGVuIiwiaW5pdE5vd1RpbWVyIiwibW9tZW50IiwiZm9ybWF0IiwidXBkYXRlVGltZSIsImR0IiwiRGF0ZSIsInRleHQiLCJzZXRJbnRlcnZhbCIsImluaXRSVEwiLCJtYWluY3NzIiwiYnNjc3MiLCJjaGVja2VkIiwiaW5pdFNpZGViYXIiLCIkaHRtbCIsIiRzaWRlYmFyIiwic2lkZWJhckNvbGxhcHNlIiwiY3VycmVudEl0ZW0iLCJ1c2VBc2lkZUhvdmVyIiwiZXZlbnROYW1lIiwiaXNUb3VjaCIsInN1Yk5hdiIsImlzU2lkZWJhckNvbGxhcHNlZCIsInRvZ2dsZU1lbnVJdGVtIiwic2lkZWJhckFkZEJhY2tkcm9wIiwic2lkZWJhckFueWNsaWNrQ2xvc2UiLCIkdGFyZ2V0IiwiJGJhY2tkcm9wIiwicmVtb3ZlRmxvYXRpbmdOYXYiLCJ0b2dnbGVUb3VjaEl0ZW0iLCIkbGlzdEl0ZW0iLCJ1bCIsIiRhc2lkZSIsIiRhc2lkZUlubmVyIiwibWFyIiwiaXRlbVRvcCIsInZ3SGVpZ2h0IiwiYm9keSIsImNsaWVudEhlaWdodCIsImlzRml4ZWQiLCJib3R0b20iLCJpc1NpZGViYXJUb2dnbGVkIiwiaXNNb2JpbGUiLCJjbGllbnRXaWR0aCIsInRhYmxldCIsImluaXRTbGltc1Nyb2xsIiwic2xpbVNjcm9sbCIsImRlZmF1bHRIZWlnaHQiLCJoZWlnaHQiLCJpbml0VGFibGVDaGVja0FsbCIsIiR0aGlzIiwiY2hlY2tib3giLCJ0YWJsZSIsImluaXRUb2dnbGVTdGF0ZSIsIm5vUGVyc2lzdCIsInJlbW92ZVN0YXRlIiwiYWRkU3RhdGUiLCJFdmVudCIsInJlc2l6ZUV2ZW50IiwiaW5pdFVJRXZlbnQiLCJTVE9SQUdFX0tFWV9OQU1FIiwiQXJyYXkiLCJzcGxpY2UiLCIkZWxlbSIsImpvaW4iLCJpbml0VHJpZ2dlclJlc2l6ZSIsInNldFRpbWVvdXQiLCJldnQiLCJpbml0Q3VzdG9tIl0sIm1hcHBpbmdzIjoiOzs7O0FBQUE7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFFQSxXQUFBQSxNQUFBLEVBQUFDLE9BQUEsRUFBQTtBQUNBLE1BQUEsUUFBQUMsT0FBQSx5Q0FBQUEsT0FBQSxPQUFBLFFBQUEsRUFBQTtBQUFBO0FBQ0FDLElBQUFBLE1BQUEsQ0FBQUQsT0FBQSxHQUFBRCxPQUFBLEVBQUE7QUFDQSxHQUZBLE1BRUE7QUFBQTtBQUNBLFFBQUEsT0FBQUQsTUFBQSxDQUFBSSxNQUFBLEtBQUEsV0FBQSxFQUNBSixNQUFBLENBQUFLLENBQUEsR0FBQUosT0FBQSxFQUFBO0FBQ0E7QUFDQSxDQVBBLEVBT0FLLE1BUEEsRUFPQSxZQUFBO0FBRUE7QUFDQSxXQUFBQyxTQUFBLENBQUFDLEdBQUEsRUFBQTtBQUNBLFdBQUEsWUFBQUEsR0FBQSxJQUFBQSxHQUFBLEtBQUFGLE1BQUEsR0FBQSxHQUFBRyxLQUFBLENBQUFDLElBQUEsQ0FBQUYsR0FBQSxDQUFBLEdBQUEsQ0FBQUEsR0FBQSxDQUFBO0FBQ0E7O0FBRUEsV0FBQUcsT0FBQSxDQUFBQyxHQUFBLEVBQUFDLEVBQUEsRUFBQTtBQUNBLFdBQUEsR0FBQUYsTUFBQSxDQUFBRCxJQUFBLENBQUFFLEdBQUEsRUFBQUMsRUFBQSxDQUFBO0FBQ0E7O0FBRUEsV0FBQUMsR0FBQSxDQUFBRixHQUFBLEVBQUFDLEVBQUEsRUFBQTtBQUNBLFdBQUEsR0FBQUMsR0FBQSxDQUFBSixJQUFBLENBQUFFLEdBQUEsRUFBQUMsRUFBQSxDQUFBO0FBQ0E7O0FBRUEsV0FBQUUsT0FBQSxDQUFBQyxJQUFBLEVBQUFDLFFBQUEsRUFBQTtBQUNBLFdBQUEsQ0FBQUMsT0FBQSxDQUFBQyxTQUFBLENBQUFKLE9BQUEsSUFBQUcsT0FBQSxDQUFBQyxTQUFBLENBQUFDLGlCQUFBLEVBQUFWLElBQUEsQ0FBQU0sSUFBQSxFQUFBQyxRQUFBLENBQUE7QUFDQSxHQWpCQSxDQW1CQTs7O0FBQ0EsTUFBQUksWUFBQSxHQUFBLFNBQUFBLFlBQUEsR0FBQTtBQUNBLFNBQUFDLE1BQUEsR0FBQSxFQUFBO0FBQ0EsR0FGQTs7QUFHQUQsRUFBQUEsWUFBQSxDQUFBRixTQUFBLEdBQUE7QUFDQTtBQUNBSSxJQUFBQSxJQUFBLEVBQUEsY0FBQUMsS0FBQSxFQUFBQyxRQUFBLEVBQUFDLE1BQUEsRUFBQTtBQUNBLFVBQUFDLElBQUEsR0FBQUgsS0FBQSxDQUFBSSxLQUFBLENBQUEsR0FBQSxFQUFBLENBQUEsQ0FBQTtBQUNBRixNQUFBQSxNQUFBLENBQUFHLGdCQUFBLENBQUFGLElBQUEsRUFBQUYsUUFBQSxFQUFBLEtBQUE7QUFDQSxXQUFBSCxNQUFBLENBQUFFLEtBQUEsSUFBQTtBQUNBRyxRQUFBQSxJQUFBLEVBQUFBLElBREE7QUFFQUYsUUFBQUEsUUFBQSxFQUFBQTtBQUZBLE9BQUE7QUFJQSxLQVRBO0FBVUFLLElBQUFBLE1BQUEsRUFBQSxnQkFBQU4sS0FBQSxFQUFBRSxNQUFBLEVBQUE7QUFDQSxVQUFBRixLQUFBLElBQUEsS0FBQUYsTUFBQSxFQUFBO0FBQ0FJLFFBQUFBLE1BQUEsQ0FBQUssbUJBQUEsQ0FBQSxLQUFBVCxNQUFBLENBQUFFLEtBQUEsRUFBQUcsSUFBQSxFQUFBLEtBQUFMLE1BQUEsQ0FBQUUsS0FBQSxFQUFBQyxRQUFBLEVBQUEsS0FBQTtBQUNBLGVBQUEsS0FBQUgsTUFBQSxDQUFBRSxLQUFBLENBQUE7QUFDQTtBQUNBO0FBZkEsR0FBQSxDQXZCQSxDQXlDQTs7QUFDQSxNQUFBUSxJQUFBLEdBQUEsU0FBQUEsSUFBQSxDQUFBZixRQUFBLEVBQUE7QUFDQSxTQUFBQSxRQUFBLEdBQUFBLFFBQUE7QUFDQSxXQUFBLEtBQUFnQixNQUFBLENBQUEsRUFBQSxDQUFBO0FBQ0EsR0FIQSxDQTFDQSxDQStDQTs7O0FBQ0FELEVBQUFBLElBQUEsQ0FBQUUsV0FBQSxHQUFBLFVBQUFDLEtBQUEsRUFBQUMsS0FBQSxFQUFBO0FBQ0EsUUFBQUMsRUFBQSxHQUFBLElBQUFMLElBQUEsQ0FBQUcsS0FBQSxDQUFBO0FBQ0EsV0FBQUUsRUFBQSxDQUFBQyxJQUFBLENBQUFGLEtBQUEsQ0FBQTtBQUNBLEdBSEEsQ0FoREEsQ0FxREE7OztBQUNBSixFQUFBQSxJQUFBLENBQUFiLFNBQUEsR0FBQTtBQUNBb0IsSUFBQUEsV0FBQSxFQUFBUCxJQURBOztBQUVBO0FBQ0E7QUFDQTtBQUNBO0FBQ0FNLElBQUFBLElBQUEsRUFBQSxjQUFBRixLQUFBLEVBQUE7QUFDQTtBQUNBLFVBQUEsQ0FBQSxLQUFBbkIsUUFBQSxFQUFBLE9BQUEsSUFBQSxDQUZBLENBR0E7O0FBQ0EsVUFBQSxPQUFBLEtBQUFBLFFBQUEsS0FBQSxRQUFBLEVBQUE7QUFDQTtBQUNBLFlBQUEsS0FBQUEsUUFBQSxDQUFBLENBQUEsTUFBQSxHQUFBLEVBQUE7QUFDQSxjQUFBdUIsSUFBQSxHQUFBLEtBQUFQLE1BQUEsQ0FBQSxDQUFBLEtBQUFRLE9BQUEsQ0FBQSxLQUFBeEIsUUFBQSxDQUFBLENBQUEsQ0FBQTs7QUFDQSxpQkFBQW1CLEtBQUEsR0FBQUksSUFBQSxDQUFBRSxJQUFBLENBQUFOLEtBQUEsQ0FBQSxHQUFBSSxJQUFBO0FBQ0EsU0FIQSxNQUlBLE9BQUEsS0FBQVAsTUFBQSxDQUFBMUIsU0FBQSxDQUFBb0MsUUFBQSxDQUFBQyxnQkFBQSxDQUFBLEtBQUEzQixRQUFBLENBQUEsQ0FBQSxDQUFBO0FBQ0EsT0FYQSxDQVlBOzs7QUFDQSxVQUFBLEtBQUFBLFFBQUEsQ0FBQTRCLFFBQUEsRUFDQSxPQUFBLEtBQUFaLE1BQUEsQ0FBQSxDQUFBLEtBQUFoQixRQUFBLENBQUEsQ0FBQSxDQURBLEtBRUE7QUFDQSxZQUFBLE9BQUEsS0FBQUEsUUFBQSxLQUFBLFVBQUEsRUFDQSxPQUFBLEtBQUFnQixNQUFBLENBQUEsQ0FBQVUsUUFBQSxDQUFBLEVBQUFHLEtBQUEsQ0FBQSxLQUFBN0IsUUFBQSxDQUFBLENBakJBLENBa0JBOztBQUNBLGFBQUEsS0FBQWdCLE1BQUEsQ0FBQTFCLFNBQUEsQ0FBQSxLQUFBVSxRQUFBLENBQUEsQ0FBQTtBQUNBLEtBMUJBOztBQTJCQTtBQUNBO0FBQ0E7QUFDQTtBQUNBd0IsSUFBQUEsT0FBQSxFQUFBLGlCQUFBTSxHQUFBLEVBQUE7QUFDQSxVQUFBQyxRQUFBLEdBQUFELEdBQUEsQ0FBQUUsTUFBQSxDQUFBRixHQUFBLENBQUFHLE9BQUEsQ0FBQSxHQUFBLElBQUEsQ0FBQSxFQUFBSCxHQUFBLENBQUFHLE9BQUEsQ0FBQSxHQUFBLElBQUEsQ0FBQSxFQUFBQyxPQUFBLENBQUEsR0FBQSxFQUFBLEVBQUEsQ0FBQTtBQUNBLGFBQUFSLFFBQUEsQ0FBQVMsYUFBQSxDQUFBSixRQUFBLENBQUE7QUFDQSxLQWxDQTs7QUFtQ0E7QUFDQWYsSUFBQUEsTUFBQSxFQUFBLGdCQUFBb0IsUUFBQSxFQUFBO0FBQ0EsVUFBQUMsQ0FBQSxHQUFBLENBQUE7O0FBQ0EsYUFBQUEsQ0FBQSxHQUFBRCxRQUFBLENBQUFFLE1BQUEsRUFBQUQsQ0FBQSxFQUFBO0FBQUEsZUFBQSxLQUFBQSxDQUFBLENBQUE7QUFBQSxPQUZBLENBRUE7OztBQUNBLFdBQUFELFFBQUEsR0FBQUEsUUFBQTtBQUNBLFdBQUFFLE1BQUEsR0FBQUYsUUFBQSxDQUFBRSxNQUFBOztBQUNBLFdBQUFELENBQUEsR0FBQSxDQUFBLEVBQUFBLENBQUEsR0FBQUQsUUFBQSxDQUFBRSxNQUFBLEVBQUFELENBQUEsRUFBQTtBQUFBLGFBQUFBLENBQUEsSUFBQUQsUUFBQSxDQUFBQyxDQUFBLENBQUE7QUFBQSxPQUxBLENBS0E7OztBQUNBLGFBQUEsSUFBQTtBQUNBLEtBM0NBO0FBNENBRSxJQUFBQSxNQUFBLEVBQUEsZ0JBQUFDLEVBQUEsRUFBQUMsR0FBQSxFQUFBO0FBQ0EsVUFBQUMsQ0FBQSxHQUFBLEtBQUFOLFFBQUEsQ0FBQSxDQUFBLENBQUE7QUFDQSxhQUFBTSxDQUFBLEdBQUFGLEVBQUEsR0FBQUEsRUFBQSxDQUFBL0MsSUFBQSxDQUFBLElBQUEsRUFBQWlELENBQUEsQ0FBQSxHQUFBQSxDQUFBLEdBQUFELEdBQUE7QUFDQSxLQS9DQTs7QUFnREE7QUFDQUUsSUFBQUEsUUFBQSxFQUFBLGtCQUFBQyxNQUFBLEVBQUFDLFNBQUEsRUFBQTtBQUNBLFVBQUFDLEdBQUEsR0FBQUQsU0FBQSxDQUFBbEMsS0FBQSxDQUFBLEdBQUEsQ0FBQTs7QUFDQSxVQUFBbUMsR0FBQSxDQUFBUixNQUFBLEdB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QUEsRUFBQSxDQUFBO0FBQ0FBLFFBQUFBLE1BQUEsQ0FBQTJJLGFBQUEsQ0FBQStNLEdBQUEsRUFKQSxDQUtBO0FBQ0E7QUFDQSxPQVBBLEVBT0ExUixLQUFBLElBQUEsR0FQQSxDQUFBO0FBUUEsS0FUQTtBQVVBO0FBRUEsQ0FwQkEsSSxDQ0xBO0FBQ0E7OztBQUVBLENBQUEsWUFBQTtBQUNBOztBQUVBakUsRUFBQUEsQ0FBQSxDQUFBNFYsVUFBQSxDQUFBOztBQUVBLFdBQUFBLFVBQUEsR0FBQSxDQUVBO0FBRUE7QUFFQSxDQVhBIiwiZmlsZSI6ImFwcC5qcyIsInNvdXJjZXNDb250ZW50IjpbIi8qKlxyXG4gKiBUaGlzIGxpYnJhcnkgd2FzIGNyZWF0ZWQgdG8gZW11bGF0ZSBzb21lIGpRdWVyeSBmZWF0dXJlc1xyXG4gKiB1c2VkIGluIHRoaXMgdGVtcGxhdGUgb25seSB3aXRoIEphdmFzY3JpcHQgYW5kIERPTVxyXG4gKiBtYW5pcHVsYXRpb24gZnVuY3Rpb25zIChJRTEwKykuXHJcbiAqIEFsbCBtZXRob2RzIHdlcmUgZGVzaWduZWQgZm9yIGFuIGFkZXF1YXRlIGFuZCBzcGVjaWZpYyB1c2VcclxuICogYW5kIGRvbid0IHBlcmZvcm0gYSBkZWVwIHZhbGlkYXRpb24gb24gdGhlIGFyZ3VtZW50cyBwcm92aWRlZC5cclxuICpcclxuICogSU1QT1JUQU5UOlxyXG4gKiA9PT09PT09PT09XHJcbiAqIEl0J3Mgc3VnZ2VzdGVkIE5PVCB0byB1c2UgdGhpcyBsaWJyYXJ5IGV4dGVuc2l2ZWx5IHVubGVzcyB5b3VcclxuICogdW5kZXJzdGFuZCB3aGF0IGVhY2ggbWV0aG9kIGRvZXMuIEluc3RlYWQsIHVzZSBvbmx5IEpTIG9yXHJcbiAqIHlvdSBtaWdodCBldmVuIG5lZWQgalF1ZXJ5LlxyXG4gKi9cclxuXHJcbihmdW5jdGlvbihnbG9iYWwsIGZhY3RvcnkpIHtcclxuICAgIGlmICh0eXBlb2YgZXhwb3J0cyA9PT0gJ29iamVjdCcpIHsgLy8gQ29tbW9uSlMtbGlrZVxyXG4gICAgICAgIG1vZHVsZS5leHBvcnRzID0gZmFjdG9yeSgpO1xyXG4gICAgfSBlbHNlIHsgLy8gQnJvd3NlclxyXG4gICAgICAgIGlmICh0eXBlb2YgZ2xvYmFsLmpRdWVyeSA9PT0gJ3VuZGVmaW5lZCcpXHJcbiAgICAgICAgICAgIGdsb2JhbC4kID0gZmFjdG9yeSgpO1xyXG4gICAgfVxyXG59KHdpbmRvdywgZnVuY3Rpb24oKSB7XHJcblxyXG4gICAgLy8gSEVMUEVSU1xyXG4gICAgZnVuY3Rpb24gYXJyYXlGcm9tKG9iaikge1xyXG4gICAgICAgIHJldHVybiAoJ2xlbmd0aCcgaW4gb2JqKSAmJiAob2JqICE9PSB3aW5kb3cpID8gW10uc2xpY2UuY2FsbChvYmopIDogW29ial07XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gZmlsdGVyKGN0eCwgZm4pIHtcclxuICAgICAgICByZXR1cm4gW10uZmlsdGVyLmNhbGwoY3R4LCBmbik7XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gbWFwKGN0eCwgZm4pIHtcclxuICAgICAgICByZXR1cm4gW10ubWFwLmNhbGwoY3R4LCBmbik7XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gbWF0Y2hlcyhpdGVtLCBzZWxlY3Rvcikge1xyXG4gICAgICAgIHJldHVybiAoRWxlbWVudC5wcm90b3R5cGUubWF0Y2hlcyB8fCBFbGVtZW50LnByb3RvdHlwZS5tc01hdGNoZXNTZWxlY3RvcikuY2FsbChpdGVtLCBzZWxlY3RvcilcclxuICAgIH1cclxuXHJcbiAgICAvLyBFdmVudHMgaGFuZGxlciB3aXRoIHNpbXBsZSBzY29wZWQgZXZlbnRzIHN1cHBvcnRcclxuICAgIHZhciBFdmVudEhhbmRsZXIgPSBmdW5jdGlvbigpIHtcclxuICAgICAgICB0aGlzLmV2ZW50cyA9IHt9O1xyXG4gICAgfVxyXG4gICAgRXZlbnRIYW5kbGVyLnByb3RvdHlwZSA9IHtcclxuICAgICAgICAvLyBldmVudCBhY2NlcHRzOiAnY2xpY2snIG9yICdjbGljay5zY29wZSdcclxuICAgICAgICBiaW5kOiBmdW5jdGlvbihldmVudCwgbGlzdGVuZXIsIHRhcmdldCkge1xyXG4gICAgICAgICAgICB2YXIgdHlwZSA9IGV2ZW50LnNwbGl0KCcuJylbMF07XHJcbiAgICAgICAgICAgIHRhcmdldC5hZGRFdmVudExpc3RlbmVyKHR5cGUsIGxpc3RlbmVyLCBmYWxzZSk7XHJcbiAgICAgICAgICAgIHRoaXMuZXZlbnRzW2V2ZW50XSA9IHtcclxuICAgICAgICAgICAgICAgIHR5cGU6IHR5cGUsXHJcbiAgICAgICAgICAgICAgICBsaXN0ZW5lcjogbGlzdGVuZXJcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgdW5iaW5kOiBmdW5jdGlvbihldmVudCwgdGFyZ2V0KSB7XHJcbiAgICAgICAgICAgIGlmIChldmVudCBpbiB0aGlzLmV2ZW50cykge1xyXG4gICAgICAgICAgICAgICAgdGFyZ2V0LnJlbW92ZUV2ZW50TGlzdGVuZXIodGhpcy5ldmVudHNbZXZlbnRdLnR5cGUsIHRoaXMuZXZlbnRzW2V2ZW50XS5saXN0ZW5lciwgZmFsc2UpO1xyXG4gICAgICAgICAgICAgICAgZGVsZXRlIHRoaXMuZXZlbnRzW2V2ZW50XTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH1cclxuICAgIH1cclxuXHJcbiAgICAvLyBPYmplY3QgRGVmaW5pdGlvblxyXG4gICAgdmFyIFdyYXAgPSBmdW5jdGlvbihzZWxlY3Rvcikge1xyXG4gICAgICAgIHRoaXMuc2VsZWN0b3IgPSBzZWxlY3RvcjtcclxuICAgICAgICByZXR1cm4gdGhpcy5fc2V0dXAoW10pO1xyXG4gICAgfVxyXG5cclxuICAgIC8vIENPTlNUUlVDVE9SXHJcbiAgICBXcmFwLkNvbnN0cnVjdG9yID0gZnVuY3Rpb24ocGFyYW0sIGF0dHJzKSB7XHJcbiAgICAgICAgdmFyIGVsID0gbmV3IFdyYXAocGFyYW0pO1xyXG4gICAgICAgIHJldHVybiBlbC5pbml0KGF0dHJzKTtcclxuICAgIH07XHJcblxyXG4gICAgLy8gQ29yZSBtZXRob2RzXHJcbiAgICBXcmFwLnByb3RvdHlwZSA9IHtcclxuICAgICAgICBjb25zdHJ1Y3RvcjogV3JhcCxcclxuICAgICAgICAvKipcclxuICAgICAgICAgKiBJbml0aWFsaXplIHRoZSBvYmplY3QgZGVwZW5kaW5nIG9uIHBhcmFtIHR5cGVcclxuICAgICAgICAgKiBbYXR0cnNdIG9ubHkgdG8gaGFuZGxlICQoaHRtbFN0cmluZywge2F0dHJpYnV0ZXN9KVxyXG4gICAgICAgICAqL1xyXG4gICAgICAgIGluaXQ6IGZ1bmN0aW9uKGF0dHJzKSB7XHJcbiAgICAgICAgICAgIC8vIGVtcHR5IG9iamVjdFxyXG4gICAgICAgICAgICBpZiAoIXRoaXMuc2VsZWN0b3IpIHJldHVybiB0aGlzO1xyXG4gICAgICAgICAgICAvLyBzZWxlY3RvciA9PT0gc3RyaW5nXHJcbiAgICAgICAgICAgIGlmICh0eXBlb2YgdGhpcy5zZWxlY3RvciA9PT0gJ3N0cmluZycpIHtcclxuICAgICAgICAgICAgICAgIC8vIGlmIGxvb2tzIGxpa2UgbWFya3VwLCB0cnkgdG8gY3JlYXRlIGFuIGVsZW1lbnRcclxuICAgICAgICAgICAgICAgIGlmICh0aGlzLnNlbGVjdG9yWzBdID09PSAnPCcpIHtcclxuICAgICAgICAgICAgICAgICAgICB2YXIgZWxlbSA9IHRoaXMuX3NldHVwKFt0aGlzLl9jcmVhdGUodGhpcy5zZWxlY3RvcildKVxyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBhdHRycyA/IGVsZW0uYXR0cihhdHRycykgOiBlbGVtO1xyXG4gICAgICAgICAgICAgICAgfSBlbHNlXHJcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuX3NldHVwKGFycmF5RnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKHRoaXMuc2VsZWN0b3IpKSlcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAvLyBzZWxlY3RvciA9PT0gRE9NRWxlbWVudFxyXG4gICAgICAgICAgICBpZiAodGhpcy5zZWxlY3Rvci5ub2RlVHlwZSlcclxuICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLl9zZXR1cChbdGhpcy5zZWxlY3Rvcl0pXHJcbiAgICAgICAgICAgIGVsc2UgLy8gc2hvcnRoYW5kIGZvciBET01SZWFkeVxyXG4gICAgICAgICAgICAgICAgaWYgKHR5cGVvZiB0aGlzLnNlbGVjdG9yID09PSAnZnVuY3Rpb24nKVxyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLl9zZXR1cChbZG9jdW1lbnRdKS5yZWFkeSh0aGlzLnNlbGVjdG9yKVxyXG4gICAgICAgICAgICAvLyBBcnJheSBsaWtlIG9iamVjdHMgKGUuZy4gTm9kZUxpc3QvSFRNTENvbGxlY3Rpb24pXHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9zZXR1cChhcnJheUZyb20odGhpcy5zZWxlY3RvcikpXHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKipcclxuICAgICAgICAgKiBDcmVhdGVzIGEgRE9NIGVsZW1lbnQgZnJvbSBhIHN0cmluZ1xyXG4gICAgICAgICAqIFN0cmljdGx5IHN1cHBvcnRzIHRoZSBmb3JtOiAnPHRhZz4nIG9yICc8dGFnLz4nXHJcbiAgICAgICAgICovXHJcbiAgICAgICAgX2NyZWF0ZTogZnVuY3Rpb24oc3RyKSB7XHJcbiAgICAgICAgICAgIHZhciBub2RlTmFtZSA9IHN0ci5zdWJzdHIoc3RyLmluZGV4T2YoJzwnKSArIDEsIHN0ci5pbmRleE9mKCc+JykgLSAxKS5yZXBsYWNlKCcvJywgJycpXHJcbiAgICAgICAgICAgIHJldHVybiBkb2N1bWVudC5jcmVhdGVFbGVtZW50KG5vZGVOYW1lKTtcclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKiBzZXR1cCBwcm9wZXJ0aWVzIGFuZCBhcnJheSB0byBlbGVtZW50IHNldCAqL1xyXG4gICAgICAgIF9zZXR1cDogZnVuY3Rpb24oZWxlbWVudHMpIHtcclxuICAgICAgICAgICAgdmFyIGkgPSAwO1xyXG4gICAgICAgICAgICBmb3IgKDsgaSA8IGVsZW1lbnRzLmxlbmd0aDsgaSsrKSBkZWxldGUgdGhpc1tpXTsgLy8gY2xlYW4gdXAgb2xkIHNldFxyXG4gICAgICAgICAgICB0aGlzLmVsZW1lbnRzID0gZWxlbWVudHM7XHJcbiAgICAgICAgICAgIHRoaXMubGVuZ3RoID0gZWxlbWVudHMubGVuZ3RoO1xyXG4gICAgICAgICAgICBmb3IgKGkgPSAwOyBpIDwgZWxlbWVudHMubGVuZ3RoOyBpKyspIHRoaXNbaV0gPSBlbGVtZW50c1tpXSAvLyBuZXcgc2V0XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzO1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgX2ZpcnN0OiBmdW5jdGlvbihjYiwgcmV0KSB7XHJcbiAgICAgICAgICAgIHZhciBmID0gdGhpcy5lbGVtZW50c1swXTtcclxuICAgICAgICAgICAgcmV0dXJuIGYgPyAoY2IgPyBjYi5jYWxsKHRoaXMsIGYpIDogZikgOiByZXQ7XHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKiogQ29tbW9uIGZ1bmN0aW9uIGZvciBjbGFzcyBtYW5pcHVsYXRpb24gICovXHJcbiAgICAgICAgX2NsYXNzZXM6IGZ1bmN0aW9uKG1ldGhvZCwgY2xhc3NuYW1lKSB7XHJcbiAgICAgICAgICAgIHZhciBjbHMgPSBjbGFzc25hbWUuc3BsaXQoJyAnKTtcclxuICAgICAgICAgICAgaWYgKGNscy5sZW5ndGggPiAxKSB7XHJcbiAgICAgICAgICAgICAgICBjbHMuZm9yRWFjaCh0aGlzLl9jbGFzc2VzLmJpbmQodGhpcywgbWV0aG9kKSlcclxuICAgICAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgICAgIGlmIChtZXRob2QgPT09ICdjb250YWlucycpIHtcclxuICAgICAgICAgICAgICAgICAgICB2YXIgZWxlbSA9IHRoaXMuX2ZpcnN0KCk7XHJcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGVsZW0gPyBlbGVtLmNsYXNzTGlzdC5jb250YWlucyhjbGFzc25hbWUpIDogZmFsc2U7XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gKGNsYXNzbmFtZSA9PT0gJycpID8gdGhpcyA6IHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgaXRlbS5jbGFzc0xpc3RbbWV0aG9kXShjbGFzc25hbWUpO1xyXG4gICAgICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqXHJcbiAgICAgICAgICogTXVsdGkgcHVycG9zZSBmdW5jdGlvbiB0byBzZXQgb3IgZ2V0IGEgKGtleSwgdmFsdWUpXHJcbiAgICAgICAgICogSWYgbm8gdmFsdWUsIHdvcmtzIGFzIGEgZ2V0dGVyIGZvciB0aGUgZ2l2ZW4ga2V5XHJcbiAgICAgICAgICoga2V5IGNhbiBiZSBhbiBvYmplY3QgaW4gdGhlIGZvcm0ge2tleTogdmFsdWUsIC4uLn1cclxuICAgICAgICAgKi9cclxuICAgICAgICBfYWNjZXNzOiBmdW5jdGlvbihrZXksIHZhbHVlLCBmbikge1xyXG4gICAgICAgICAgICBpZiAodHlwZW9mIGtleSA9PT0gJ29iamVjdCcpIHtcclxuICAgICAgICAgICAgICAgIGZvciAodmFyIGsgaW4ga2V5KSB7XHJcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5fYWNjZXNzKGssIGtleVtrXSwgZm4pO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9IGVsc2UgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLl9maXJzdChmdW5jdGlvbihlbGVtKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGZuKGVsZW0sIGtleSk7XHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIGZuKGl0ZW0sIGtleSwgdmFsdWUpO1xyXG4gICAgICAgICAgICB9KTtcclxuICAgICAgICB9LFxyXG4gICAgICAgIGVhY2g6IGZ1bmN0aW9uKGZuLCBhcnIpIHtcclxuICAgICAgICAgICAgYXJyID0gYXJyID8gYXJyIDogdGhpcy5lbGVtZW50cztcclxuICAgICAgICAgICAgZm9yICh2YXIgaSA9IDA7IGkgPCBhcnIubGVuZ3RoOyBpKyspIHtcclxuICAgICAgICAgICAgICAgIGlmIChmbi5jYWxsKGFycltpXSwgaSwgYXJyW2ldKSA9PT0gZmFsc2UpXHJcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgcmV0dXJuIHRoaXM7XHJcbiAgICAgICAgfVxyXG4gICAgfVxyXG5cclxuICAgIC8qKiBBbGxvd3MgdG8gZXh0ZW5kIHdpdGggbmV3IG1ldGhvZHMgKi9cclxuICAgIFdyYXAuZXh0ZW5kID0gZnVuY3Rpb24obWV0aG9kcykge1xyXG4gICAgICAgIE9iamVjdC5rZXlzKG1ldGhvZHMpLmZvckVhY2goZnVuY3Rpb24obSkge1xyXG4gICAgICAgICAgICBXcmFwLnByb3RvdHlwZVttXSA9IG1ldGhvZHNbbV1cclxuICAgICAgICB9KVxyXG4gICAgfVxyXG5cclxuICAgIC8vIERPTSBSRUFEWVxyXG4gICAgV3JhcC5leHRlbmQoe1xyXG4gICAgICAgIHJlYWR5OiBmdW5jdGlvbihmbikge1xyXG4gICAgICAgICAgICBpZiAoZG9jdW1lbnQuYXR0YWNoRXZlbnQgPyBkb2N1bWVudC5yZWFkeVN0YXRlID09PSAnY29tcGxldGUnIDogZG9jdW1lbnQucmVhZHlTdGF0ZSAhPT0gJ2xvYWRpbmcnKSB7XHJcbiAgICAgICAgICAgICAgICBmbigpO1xyXG4gICAgICAgICAgICB9IGVsc2Uge1xyXG4gICAgICAgICAgICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsIGZuKTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICByZXR1cm4gdGhpcztcclxuICAgICAgICB9XHJcbiAgICB9KVxyXG4gICAgLy8gQUNDRVNTXHJcbiAgICBXcmFwLmV4dGVuZCh7XHJcbiAgICAgICAgLyoqIEdldCBvciBzZXQgYSBjc3MgdmFsdWUgKi9cclxuICAgICAgICBjc3M6IGZ1bmN0aW9uKGtleSwgdmFsdWUpIHtcclxuICAgICAgICAgICAgdmFyIGdldFN0eWxlID0gZnVuY3Rpb24oZSwgaykgeyByZXR1cm4gZS5zdHlsZVtrXSB8fCBnZXRDb21wdXRlZFN0eWxlKGUpW2tdOyB9O1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fYWNjZXNzKGtleSwgdmFsdWUsIGZ1bmN0aW9uKGl0ZW0sIGssIHZhbCkge1xyXG4gICAgICAgICAgICAgICAgdmFyIHVuaXQgPSAodHlwZW9mIHZhbCA9PT0gJ251bWJlcicpID8gJ3B4JyA6ICcnO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHZhbCA9PT0gdW5kZWZpbmVkID8gZ2V0U3R5bGUoaXRlbSwgaykgOiAoaXRlbS5zdHlsZVtrXSA9IHZhbCArIHVuaXQpO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqIEdldCBhbiBhdHRyaWJ1dGUgb3Igc2V0IGl0ICovXHJcbiAgICAgICAgYXR0cjogZnVuY3Rpb24oa2V5LCB2YWx1ZSkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fYWNjZXNzKGtleSwgdmFsdWUsIGZ1bmN0aW9uKGl0ZW0sIGssIHZhbCkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHZhbCA9PT0gdW5kZWZpbmVkID8gaXRlbS5nZXRBdHRyaWJ1dGUoaykgOiBpdGVtLnNldEF0dHJpYnV0ZShrLCB2YWwpXHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKiogR2V0IGEgcHJvcGVydHkgb3Igc2V0IGl0ICovXHJcbiAgICAgICAgcHJvcDogZnVuY3Rpb24oa2V5LCB2YWx1ZSkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fYWNjZXNzKGtleSwgdmFsdWUsIGZ1bmN0aW9uKGl0ZW0sIGssIHZhbCkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHZhbCA9PT0gdW5kZWZpbmVkID8gaXRlbVtrXSA6IChpdGVtW2tdID0gdmFsKTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9LFxyXG4gICAgICAgIHBvc2l0aW9uOiBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2ZpcnN0KGZ1bmN0aW9uKGVsZW0pIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiB7IGxlZnQ6IGVsZW0ub2Zmc2V0TGVmdCwgdG9wOiBlbGVtLm9mZnNldFRvcCB9XHJcbiAgICAgICAgICAgIH0pO1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgc2Nyb2xsVG9wOiBmdW5jdGlvbih2YWx1ZSkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fYWNjZXNzKCdzY3JvbGxUb3AnLCB2YWx1ZSwgZnVuY3Rpb24oaXRlbSwgaywgdmFsKSB7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gdmFsID09PSB1bmRlZmluZWQgPyBpdGVtW2tdIDogKGl0ZW1ba10gPSB2YWwpO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgb3V0ZXJIZWlnaHQ6IGZ1bmN0aW9uKGluY2x1ZGVNYXJnaW4pIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2ZpcnN0KGZ1bmN0aW9uKGVsZW0pIHtcclxuICAgICAgICAgICAgICAgIHZhciBzdHlsZSA9IGdldENvbXB1dGVkU3R5bGUoZWxlbSk7XHJcbiAgICAgICAgICAgICAgICB2YXIgbWFyZ2lucyA9IGluY2x1ZGVNYXJnaW4gPyAocGFyc2VJbnQoc3R5bGUubWFyZ2luVG9wLCAxMCkgKyBwYXJzZUludChzdHlsZS5tYXJnaW5Cb3R0b20sIDEwKSkgOiAwO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGVsZW0ub2Zmc2V0SGVpZ2h0ICsgbWFyZ2lucztcclxuICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKipcclxuICAgICAgICAgKiBGaW5kIHRoZSBwb3NpdGlvbiBvZiB0aGUgZmlyc3QgZWxlbWVudCBpbiB0aGUgc2V0XHJcbiAgICAgICAgICogcmVsYXRpdmUgdG8gaXRzIHNpYmxpbmcgZWxlbWVudHMuXHJcbiAgICAgICAgICovXHJcbiAgICAgICAgaW5kZXg6IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fZmlyc3QoZnVuY3Rpb24oZWwpIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiBhcnJheUZyb20oZWwucGFyZW50Tm9kZS5jaGlsZHJlbikuaW5kZXhPZihlbClcclxuICAgICAgICAgICAgfSwgLTEpO1xyXG4gICAgICAgIH1cclxuICAgIH0pXHJcbiAgICAvLyBMT09LVVBcclxuICAgIFdyYXAuZXh0ZW5kKHtcclxuICAgICAgICBjaGlsZHJlbjogZnVuY3Rpb24oc2VsZWN0b3IpIHtcclxuICAgICAgICAgICAgdmFyIGNoaWxkcyA9IFtdO1xyXG4gICAgICAgICAgICB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgY2hpbGRzID0gY2hpbGRzLmNvbmNhdChtYXAoaXRlbS5jaGlsZHJlbiwgZnVuY3Rpb24oaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBpdGVtXHJcbiAgICAgICAgICAgICAgICB9KSlcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgcmV0dXJuIFdyYXAuQ29uc3RydWN0b3IoY2hpbGRzKS5maWx0ZXIoc2VsZWN0b3IpO1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgc2libGluZ3M6IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICB2YXIgc2licyA9IFtdXHJcbiAgICAgICAgICAgIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBzaWJzID0gc2licy5jb25jYXQoZmlsdGVyKGl0ZW0ucGFyZW50Tm9kZS5jaGlsZHJlbiwgZnVuY3Rpb24oY2hpbGQpIHtcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gY2hpbGQgIT09IGl0ZW07XHJcbiAgICAgICAgICAgICAgICB9KSlcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgcmV0dXJuIFdyYXAuQ29uc3RydWN0b3Ioc2licylcclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKiBSZXR1cm4gdGhlIHBhcmVudCBvZiBlYWNoIGVsZW1lbnQgaW4gdGhlIGN1cnJlbnQgc2V0ICovXHJcbiAgICAgICAgcGFyZW50OiBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgdmFyIHBhciA9IG1hcCh0aGlzLmVsZW1lbnRzLCBmdW5jdGlvbihpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gaXRlbS5wYXJlbnROb2RlO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICByZXR1cm4gV3JhcC5Db25zdHJ1Y3RvcihwYXIpXHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKiogUmV0dXJuIEFMTCBwYXJlbnRzIG9mIGVhY2ggZWxlbWVudCBpbiB0aGUgY3VycmVudCBzZXQgKi9cclxuICAgICAgICBwYXJlbnRzOiBmdW5jdGlvbihzZWxlY3Rvcikge1xyXG4gICAgICAgICAgICB2YXIgcGFyID0gW107XHJcbiAgICAgICAgICAgIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBmb3IgKHZhciBwID0gaXRlbS5wYXJlbnRFbGVtZW50OyBwOyBwID0gcC5wYXJlbnRFbGVtZW50KVxyXG4gICAgICAgICAgICAgICAgICAgIHBhci5wdXNoKHApO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICByZXR1cm4gV3JhcC5Db25zdHJ1Y3RvcihwYXIpLmZpbHRlcihzZWxlY3RvcilcclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKlxyXG4gICAgICAgICAqIEdldCB0aGUgZGVzY2VuZGFudHMgb2YgZWFjaCBlbGVtZW50IGluIHRoZSBzZXQsIGZpbHRlcmVkIGJ5IGEgc2VsZWN0b3JcclxuICAgICAgICAgKiBTZWxlY3RvciBjYW4ndCBzdGFydCB3aXRoIFwiPlwiICg6c2NvcGUgbm90IHN1cHBvcnRlZCBvbiBJRSkuXHJcbiAgICAgICAgICovXHJcbiAgICAgICAgZmluZDogZnVuY3Rpb24oc2VsZWN0b3IpIHtcclxuICAgICAgICAgICAgdmFyIGZvdW5kID0gW11cclxuICAgICAgICAgICAgdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIGZvdW5kID0gZm91bmQuY29uY2F0KG1hcChpdGVtLnF1ZXJ5U2VsZWN0b3JBbGwoIC8qJzpzY29wZSAnICsgKi8gc2VsZWN0b3IpLCBmdW5jdGlvbihmaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBmaXRlbVxyXG4gICAgICAgICAgICAgICAgfSkpXHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIHJldHVybiBXcmFwLkNvbnN0cnVjdG9yKGZvdW5kKVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqIGZpbHRlciB0aGUgYWN0dWFsIHNldCBiYXNlZCBvbiBnaXZlbiBzZWxlY3RvciAqL1xyXG4gICAgICAgIGZpbHRlcjogZnVuY3Rpb24oc2VsZWN0b3IpIHtcclxuICAgICAgICAgICAgaWYgKCFzZWxlY3RvcikgcmV0dXJuIHRoaXM7XHJcbiAgICAgICAgICAgIHZhciByZXMgPSBmaWx0ZXIodGhpcy5lbGVtZW50cywgZnVuY3Rpb24oaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIG1hdGNoZXMoaXRlbSwgc2VsZWN0b3IpXHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIHJldHVybiBXcmFwLkNvbnN0cnVjdG9yKHJlcylcclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKiBXb3JrcyBvbmx5IHdpdGggYSBzdHJpbmcgc2VsZWN0b3IgKi9cclxuICAgICAgICBpczogZnVuY3Rpb24oc2VsZWN0b3IpIHtcclxuICAgICAgICAgICAgdmFyIGZvdW5kID0gZmFsc2U7XHJcbiAgICAgICAgICAgIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gIShmb3VuZCA9IG1hdGNoZXMoaXRlbSwgc2VsZWN0b3IpKVxyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICByZXR1cm4gZm91bmQ7XHJcbiAgICAgICAgfVxyXG4gICAgfSk7XHJcbiAgICAvLyBFTEVNRU5UU1xyXG4gICAgV3JhcC5leHRlbmQoe1xyXG4gICAgICAgIC8qKlxyXG4gICAgICAgICAqIGFwcGVuZCBjdXJyZW50IHNldCB0byBnaXZlbiBub2RlXHJcbiAgICAgICAgICogZXhwZWN0cyBhIGRvbSBub2RlIG9yIHNldFxyXG4gICAgICAgICAqIGlmIGVsZW1lbnQgaXMgYSBzZXQsIHByZXBlbmRzIG9ubHkgdGhlIGZpcnN0XHJcbiAgICAgICAgICovXHJcbiAgICAgICAgYXBwZW5kVG86IGZ1bmN0aW9uKGVsZW0pIHtcclxuICAgICAgICAgICAgZWxlbSA9IGVsZW0ubm9kZVR5cGUgPyBlbGVtIDogZWxlbS5fZmlyc3QoKVxyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIGVsZW0uYXBwZW5kQ2hpbGQoaXRlbSk7XHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKipcclxuICAgICAgICAgKiBBcHBlbmQgYSBkb21Ob2RlIHRvIGVhY2ggZWxlbWVudCBpbiB0aGUgc2V0XHJcbiAgICAgICAgICogaWYgZWxlbWVudCBpcyBhIHNldCwgYXBwZW5kIG9ubHkgdGhlIGZpcnN0XHJcbiAgICAgICAgICovXHJcbiAgICAgICAgYXBwZW5kOiBmdW5jdGlvbihlbGVtKSB7XHJcbiAgICAgICAgICAgIGVsZW0gPSBlbGVtLm5vZGVUeXBlID8gZWxlbSA6IGVsZW0uX2ZpcnN0KClcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBpdGVtLmFwcGVuZENoaWxkKGVsZW0pO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqXHJcbiAgICAgICAgICogSW5zZXJ0IHRoZSBjdXJyZW50IHNldCBvZiBlbGVtZW50cyBhZnRlciB0aGUgZWxlbWVudFxyXG4gICAgICAgICAqIHRoYXQgbWF0Y2hlcyB0aGUgZ2l2ZW4gc2VsZWN0b3IgaW4gcGFyYW1cclxuICAgICAgICAgKi9cclxuICAgICAgICBpbnNlcnRBZnRlcjogZnVuY3Rpb24oc2VsZWN0b3IpIHtcclxuICAgICAgICAgICAgdmFyIHRhcmdldCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3Ioc2VsZWN0b3IpO1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIHRhcmdldC5wYXJlbnROb2RlLmluc2VydEJlZm9yZShpdGVtLCB0YXJnZXQubmV4dFNpYmxpbmcpO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqXHJcbiAgICAgICAgICogQ2xvbmVzIGFsbCBlbGVtZW50IGluIHRoZSBzZXRcclxuICAgICAgICAgKiByZXR1cm5zIGEgbmV3IHNldCB3aXRoIHRoZSBjbG9uZWQgZWxlbWVudHNcclxuICAgICAgICAgKi9cclxuICAgICAgICBjbG9uZTogZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHZhciBjbG9uZXMgPSBtYXAodGhpcy5lbGVtZW50cywgZnVuY3Rpb24oaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGl0ZW0uY2xvbmVOb2RlKHRydWUpXHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIHJldHVybiBXcmFwLkNvbnN0cnVjdG9yKGNsb25lcyk7XHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKiogUmVtb3ZlIGFsbCBub2RlIGluIHRoZSBzZXQgZnJvbSBET00uICovXHJcbiAgICAgICAgcmVtb3ZlOiBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIGRlbGV0ZSBpdGVtLmV2ZW50cztcclxuICAgICAgICAgICAgICAgIGRlbGV0ZSBpdGVtLmRhdGE7XHJcbiAgICAgICAgICAgICAgICBpZiAoaXRlbS5wYXJlbnROb2RlKSBpdGVtLnBhcmVudE5vZGUucmVtb3ZlQ2hpbGQoaXRlbSk7XHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIHRoaXMuX3NldHVwKFtdKVxyXG4gICAgICAgIH1cclxuICAgIH0pXHJcbiAgICAvLyBEQVRBU0VUU1xyXG4gICAgV3JhcC5leHRlbmQoe1xyXG4gICAgICAgIC8qKlxyXG4gICAgICAgICAqIEV4cGVjdGVkIGtleSBpbiBjYW1lbENhc2UgZm9ybWF0XHJcbiAgICAgICAgICogaWYgdmFsdWUgcHJvdmlkZWQgc2F2ZSBkYXRhIGludG8gZWxlbWVudCBzZXRcclxuICAgICAgICAgKiBpZiBub3QsIHJldHVybiBkYXRhIGZvciB0aGUgZmlyc3QgZWxlbWVudFxyXG4gICAgICAgICAqL1xyXG4gICAgICAgIGRhdGE6IGZ1bmN0aW9uKGtleSwgdmFsdWUpIHtcclxuICAgICAgICAgICAgdmFyIGhhc0pTT04gPSAvXig/Olxce1tcXHdcXFddKlxcfXxcXFtbXFx3XFxXXSpcXF0pJC8sXHJcbiAgICAgICAgICAgICAgICBkYXRhQXR0ciA9ICdkYXRhLScgKyBrZXkucmVwbGFjZSgvW0EtWl0vZywgJy0kJicpLnRvTG93ZXJDYXNlKCk7XHJcbiAgICAgICAgICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5fZmlyc3QoZnVuY3Rpb24oZWwpIHtcclxuICAgICAgICAgICAgICAgICAgICBpZiAoZWwuZGF0YSAmJiBlbC5kYXRhW2tleV0pXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiBlbC5kYXRhW2tleV07XHJcbiAgICAgICAgICAgICAgICAgICAgZWxzZSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHZhciBkYXRhID0gZWwuZ2V0QXR0cmlidXRlKGRhdGFBdHRyKVxyXG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoZGF0YSA9PT0gJ3RydWUnKSByZXR1cm4gdHJ1ZTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGRhdGEgPT09ICdmYWxzZScpIHJldHVybiBmYWxzZTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGRhdGEgPT09ICtkYXRhICsgJycpIHJldHVybiArZGF0YTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGhhc0pTT04udGVzdChkYXRhKSkgcmV0dXJuIEpTT04ucGFyc2UoZGF0YSk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiBkYXRhO1xyXG4gICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICB9IGVsc2Uge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgaXRlbS5kYXRhID0gaXRlbS5kYXRhIHx8IHt9O1xyXG4gICAgICAgICAgICAgICAgICAgIGl0ZW0uZGF0YVtrZXldID0gdmFsdWU7XHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH1cclxuICAgIH0pXHJcbiAgICAvLyBFVkVOVFNcclxuICAgIFdyYXAuZXh0ZW5kKHtcclxuICAgICAgICB0cmlnZ2VyOiBmdW5jdGlvbih0eXBlKSB7XHJcbiAgICAgICAgICAgIHR5cGUgPSB0eXBlLnNwbGl0KCcuJylbMF07IC8vIGlnbm9yZSBuYW1lc3BhY2VcclxuICAgICAgICAgICAgdmFyIGV2ZW50ID0gZG9jdW1lbnQuY3JlYXRlRXZlbnQoJ0hUTUxFdmVudHMnKTtcclxuICAgICAgICAgICAgZXZlbnQuaW5pdEV2ZW50KHR5cGUsIHRydWUsIGZhbHNlKTtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBpdGVtLmRpc3BhdGNoRXZlbnQoZXZlbnQpO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgYmx1cjogZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLnRyaWdnZXIoJ2JsdXInKVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgZm9jdXM6IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy50cmlnZ2VyKCdmb2N1cycpXHJcbiAgICAgICAgfSxcclxuICAgICAgICBvbjogZnVuY3Rpb24oZXZlbnQsIGNhbGxiYWNrKSB7XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgaWYgKCFpdGVtLmV2ZW50cykgaXRlbS5ldmVudHMgPSBuZXcgRXZlbnRIYW5kbGVyKCk7XHJcbiAgICAgICAgICAgICAgICBldmVudC5zcGxpdCgnICcpLmZvckVhY2goZnVuY3Rpb24oZXYpIHtcclxuICAgICAgICAgICAgICAgICAgICBpdGVtLmV2ZW50cy5iaW5kKGV2LCBjYWxsYmFjaywgaXRlbSk7XHJcbiAgICAgICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgb2ZmOiBmdW5jdGlvbihldmVudCkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIGlmIChpdGVtLmV2ZW50cykge1xyXG4gICAgICAgICAgICAgICAgICAgIGl0ZW0uZXZlbnRzLnVuYmluZChldmVudCwgaXRlbSk7XHJcbiAgICAgICAgICAgICAgICAgICAgZGVsZXRlIGl0ZW0uZXZlbnRzO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH1cclxuICAgIH0pXHJcbiAgICAvLyBDTEFTU0VTXHJcbiAgICBXcmFwLmV4dGVuZCh7XHJcbiAgICAgICAgdG9nZ2xlQ2xhc3M6IGZ1bmN0aW9uKGNsYXNzbmFtZSkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fY2xhc3NlcygndG9nZ2xlJywgY2xhc3NuYW1lKTtcclxuICAgICAgICB9LFxyXG4gICAgICAgIGFkZENsYXNzOiBmdW5jdGlvbihjbGFzc25hbWUpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2NsYXNzZXMoJ2FkZCcsIGNsYXNzbmFtZSk7XHJcbiAgICAgICAgfSxcclxuICAgICAgICByZW1vdmVDbGFzczogZnVuY3Rpb24oY2xhc3NuYW1lKSB7XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9jbGFzc2VzKCdyZW1vdmUnLCBjbGFzc25hbWUpO1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgaGFzQ2xhc3M6IGZ1bmN0aW9uKGNsYXNzbmFtZSkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fY2xhc3NlcygnY29udGFpbnMnLCBjbGFzc25hbWUpO1xyXG4gICAgICAgIH1cclxuICAgIH0pXHJcblxyXG5cclxuICAgIC8qKlxyXG4gICAgICogU29tZSBiYXNpYyBmZWF0dXJlcyBpbiB0aGlzIHRlbXBsYXRlIHJlbGllcyBvbiBCb290c3RyYXBcclxuICAgICAqIHBsdWdpbnMsIGxpa2UgQ29sbGFwc2UsIERyb3Bkb3duIGFuZCBUYWIuXHJcbiAgICAgKiBCZWxvdyBjb2RlIGVtdWxhdGVzIHBsdWdpbnMgYmVoYXZpb3IgYnkgdG9nZ2xpbmcgY2xhc3Nlc1xyXG4gICAgICogZnJvbSBlbGVtZW50cyB0byBhbGxvdyBhIG1pbmltdW0gaW50ZXJhY3Rpb24gd2l0aG91dCBhbmltYXRpb24uXHJcbiAgICAgKiAtIE9ubHkgQ29sbGFwc2UgaXMgcmVxdWlyZWQgd2hpY2ggaXMgdXNlZCBieSB0aGUgc2lkZWJhci5cclxuICAgICAqIC0gVGFiIGFuZCBEcm9wZG93biBhcmUgb3B0aW9uYWwgZmVhdHVyZXMuXHJcbiAgICAgKi9cclxuXHJcbiAgICAvLyBFbXVsYXRlIGpRdWVyeSBzeW1ib2wgdG8gc2ltcGxpZnkgdXNhZ2VcclxuICAgIHZhciAkID0gV3JhcC5Db25zdHJ1Y3RvcjtcclxuXHJcbiAgICAvLyBFbXVsYXRlcyBDb2xsYXBzZSBwbHVnaW5cclxuICAgIFdyYXAuZXh0ZW5kKHtcclxuICAgICAgICBjb2xsYXBzZTogZnVuY3Rpb24oYWN0aW9uKSB7XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgdmFyICRpdGVtID0gJChpdGVtKS50cmlnZ2VyKGFjdGlvbiArICcuYnMuY29sbGFwc2UnKTtcclxuICAgICAgICAgICAgICAgIGlmIChhY3Rpb24gPT09ICd0b2dnbGUnKSAkaXRlbS5jb2xsYXBzZSgkaXRlbS5oYXNDbGFzcygnc2hvdycpID8gJ2hpZGUnIDogJ3Nob3cnKTtcclxuICAgICAgICAgICAgICAgIGVsc2UgJGl0ZW1bYWN0aW9uID09PSAnc2hvdycgPyAnYWRkQ2xhc3MnIDogJ3JlbW92ZUNsYXNzJ10oJ3Nob3cnKTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9XHJcbiAgICB9KVxyXG4gICAgLy8gSW5pdGlhbGl6YXRpb25zXHJcbiAgICAkKCdbZGF0YS10b2dnbGVdJykub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkge1xyXG4gICAgICAgIHZhciB0YXJnZXQgPSAkKGUuY3VycmVudFRhcmdldCk7XHJcbiAgICAgICAgaWYgKHRhcmdldC5pcygnYScpKSBlLnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgICAgc3dpdGNoICh0YXJnZXQuZGF0YSgndG9nZ2xlJykpIHtcclxuICAgICAgICAgICAgY2FzZSAnY29sbGFwc2UnOlxyXG4gICAgICAgICAgICAgICAgJCh0YXJnZXQuYXR0cignaHJlZicpKS5jb2xsYXBzZSgndG9nZ2xlJyk7XHJcbiAgICAgICAgICAgICAgICBicmVhaztcclxuICAgICAgICAgICAgY2FzZSAndGFiJzpcclxuICAgICAgICAgICAgICAgIHRhcmdldC5wYXJlbnQoKS5wYXJlbnQoKS5maW5kKCcuYWN0aXZlJykucmVtb3ZlQ2xhc3MoJ2FjdGl2ZScpO1xyXG4gICAgICAgICAgICAgICAgdGFyZ2V0LmFkZENsYXNzKCdhY3RpdmUnKTtcclxuICAgICAgICAgICAgICAgIHZhciB0YWJQYW5lID0gJCh0YXJnZXQuYXR0cignaHJlZicpKTtcclxuICAgICAgICAgICAgICAgIHRhYlBhbmUuc2libGluZ3MoKS5yZW1vdmVDbGFzcygnYWN0aXZlIHNob3cnKTtcclxuICAgICAgICAgICAgICAgIHRhYlBhbmUuYWRkQ2xhc3MoJ2FjdGl2ZSBzaG93Jyk7XHJcbiAgICAgICAgICAgICAgICBicmVhaztcclxuICAgICAgICAgICAgY2FzZSAnZHJvcGRvd24nOlxyXG4gICAgICAgICAgICAgICAgdmFyIGRkID0gdGFyZ2V0LnBhcmVudCgpLnRvZ2dsZUNsYXNzKCdzaG93Jyk7XHJcbiAgICAgICAgICAgICAgICBkZC5maW5kKCcuZHJvcGRvd24tbWVudScpLnRvZ2dsZUNsYXNzKCdzaG93Jyk7XHJcbiAgICAgICAgICAgICAgICBicmVhaztcclxuICAgICAgICAgICAgZGVmYXVsdDpcclxuICAgICAgICAgICAgICAgIGJyZWFrO1xyXG4gICAgICAgIH1cclxuICAgIH0pXHJcblxyXG5cclxuICAgIHJldHVybiBXcmFwLkNvbnN0cnVjdG9yXHJcblxyXG59KSk7IiwiLyohXHJcbiAqXHJcbiAqIEFuZ2xlIC0gQm9vdHN0cmFwIEFkbWluIFRlbXBsYXRlXHJcbiAqXHJcbiAqIFZlcnNpb246IEB2ZXJzaW9uQFxyXG4gKiBBdXRob3I6IEBhdXRob3JAXHJcbiAqIFdlYnNpdGU6IEB1cmxAXHJcbiAqIExpY2Vuc2U6IEBsaWNlbnNlQFxyXG4gKlxyXG4gKi9cclxuXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChmdW5jdGlvbigpIHtcclxuXHJcbiAgICAgICAgLy8gUmVzdG9yZSBib2R5IGNsYXNzZXNcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gICAgICAgIHZhciAkYm9keSA9ICQoJ2JvZHknKTtcclxuICAgICAgICBuZXcgU3RhdGVUb2dnbGVyKCkucmVzdG9yZVN0YXRlKCRib2R5KTtcclxuXHJcbiAgICAgICAgLy8gZW5hYmxlIHNldHRpbmdzIHRvZ2dsZSBhZnRlciByZXN0b3JlXHJcbiAgICAgICAgJCgnI2Noay1maXhlZCcpLnByb3AoJ2NoZWNrZWQnLCAkYm9keS5oYXNDbGFzcygnbGF5b3V0LWZpeGVkJykpO1xyXG4gICAgICAgICQoJyNjaGstY29sbGFwc2VkJykucHJvcCgnY2hlY2tlZCcsICRib2R5Lmhhc0NsYXNzKCdhc2lkZS1jb2xsYXBzZWQnKSk7XHJcbiAgICAgICAgJCgnI2Noay1jb2xsYXBzZWQtdGV4dCcpLnByb3AoJ2NoZWNrZWQnLCAkYm9keS5oYXNDbGFzcygnYXNpZGUtY29sbGFwc2VkLXRleHQnKSk7XHJcbiAgICAgICAgJCgnI2Noay1ib3hlZCcpLnByb3AoJ2NoZWNrZWQnLCAkYm9keS5oYXNDbGFzcygnbGF5b3V0LWJveGVkJykpO1xyXG4gICAgICAgICQoJyNjaGstZmxvYXQnKS5wcm9wKCdjaGVja2VkJywgJGJvZHkuaGFzQ2xhc3MoJ2FzaWRlLWZsb2F0JykpO1xyXG4gICAgICAgICQoJyNjaGstaG92ZXInKS5wcm9wKCdjaGVja2VkJywgJGJvZHkuaGFzQ2xhc3MoJ2FzaWRlLWhvdmVyJykpO1xyXG5cclxuICAgICAgICAvLyBXaGVuIHJlYWR5IGRpc3BsYXkgdGhlIG9mZnNpZGViYXJcclxuICAgICAgICAkKCcub2Zmc2lkZWJhci5kLW5vbmUnKS5yZW1vdmVDbGFzcygnZC1ub25lJyk7XHJcblxyXG4gICAgfSk7IC8vIGRvYyByZWFkeVxyXG5cclxufSkoKTsiLCIvLyBTdGFydCBCb290c3RyYXAgSlNcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRCb290c3RyYXApO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRCb290c3RyYXAoKSB7XHJcblxyXG4gICAgICAgIC8vIG5lY2Vzc2FyeSBjaGVjayBhdCBsZWFzdCB0aWwgQlMgZG9lc24ndCByZXF1aXJlIGpRdWVyeVxyXG4gICAgICAgIGlmICghJC5mbiB8fCAhJC5mbi50b29sdGlwIHx8ICEkLmZuLnBvcG92ZXIpIHJldHVybjtcclxuXHJcbiAgICAgICAgLy8gUE9QT1ZFUlxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgICQoJ1tkYXRhLXRvZ2dsZT1cInBvcG92ZXJcIl0nKS5wb3BvdmVyKCk7XHJcblxyXG4gICAgICAgIC8vIFRPT0xUSVBcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuICAgICAgICAkKCdbZGF0YS10b2dnbGU9XCJ0b29sdGlwXCJdJykudG9vbHRpcCh7XHJcbiAgICAgICAgICAgIGNvbnRhaW5lcjogJ2JvZHknXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIERST1BET1dOIElOUFVUU1xyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAgICAgICAgJCgnLmRyb3Bkb3duIGlucHV0Jykub24oJ2NsaWNrIGZvY3VzJywgZnVuY3Rpb24oZXZlbnQpIHtcclxuICAgICAgICAgICAgZXZlbnQuc3RvcFByb3BhZ2F0aW9uKCk7XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBNb2R1bGU6IGNhcmQtdG9vbHNcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRDYXJkRGlzbWlzcyk7XHJcbiAgICAkKGluaXRDYXJkQ29sbGFwc2UpO1xyXG4gICAgJChpbml0Q2FyZFJlZnJlc2gpO1xyXG5cclxuXHJcbiAgICAvKipcclxuICAgICAqIEhlbHBlciBmdW5jdGlvbiB0byBmaW5kIHRoZSBjbG9zZXN0XHJcbiAgICAgKiBhc2NlbmRpbmcgLmNhcmQgZWxlbWVudFxyXG4gICAgICovXHJcbiAgICBmdW5jdGlvbiBnZXRDYXJkUGFyZW50KGl0ZW0pIHtcclxuICAgICAgICB2YXIgZWwgPSBpdGVtLnBhcmVudEVsZW1lbnQ7XHJcbiAgICAgICAgd2hpbGUgKGVsICYmICFlbC5jbGFzc0xpc3QuY29udGFpbnMoJ2NhcmQnKSlcclxuICAgICAgICAgICAgZWwgPSBlbC5wYXJlbnRFbGVtZW50XHJcbiAgICAgICAgcmV0dXJuIGVsXHJcbiAgICB9XHJcbiAgICAvKipcclxuICAgICAqIEhlbHBlciB0byB0cmlnZ2VyIGN1c3RvbSBldmVudFxyXG4gICAgICovXHJcbiAgICBmdW5jdGlvbiB0cmlnZ2VyRXZlbnQodHlwZSwgaXRlbSwgZGF0YSkge1xyXG4gICAgICAgIHZhciBldjtcclxuICAgICAgICBpZiAodHlwZW9mIEN1c3RvbUV2ZW50ID09PSAnZnVuY3Rpb24nKSB7XHJcbiAgICAgICAgICAgIGV2ID0gbmV3IEN1c3RvbUV2ZW50KHR5cGUsIHsgZGV0YWlsOiBkYXRhIH0pO1xyXG4gICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgIGV2ID0gZG9jdW1lbnQuY3JlYXRlRXZlbnQoJ0N1c3RvbUV2ZW50Jyk7XHJcbiAgICAgICAgICAgIGV2LmluaXRDdXN0b21FdmVudCh0eXBlLCB0cnVlLCBmYWxzZSwgZGF0YSk7XHJcbiAgICAgICAgfVxyXG4gICAgICAgIGl0ZW0uZGlzcGF0Y2hFdmVudChldik7XHJcbiAgICB9XHJcblxyXG4gICAgLyoqXHJcbiAgICAgKiBEaXNtaXNzIGNhcmRzXHJcbiAgICAgKiBbZGF0YS10b29sPVwiY2FyZC1kaXNtaXNzXCJdXHJcbiAgICAgKi9cclxuICAgIGZ1bmN0aW9uIGluaXRDYXJkRGlzbWlzcygpIHtcclxuICAgICAgICB2YXIgY2FyZHRvb2xTZWxlY3RvciA9ICdbZGF0YS10b29sPVwiY2FyZC1kaXNtaXNzXCJdJ1xyXG5cclxuICAgICAgICB2YXIgY2FyZExpc3QgPSBbXS5zbGljZS5jYWxsKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoY2FyZHRvb2xTZWxlY3RvcikpXHJcblxyXG4gICAgICAgIGNhcmRMaXN0LmZvckVhY2goZnVuY3Rpb24oaXRlbSkge1xyXG4gICAgICAgICAgICBuZXcgQ2FyZERpc21pc3MoaXRlbSk7XHJcbiAgICAgICAgfSlcclxuXHJcbiAgICAgICAgZnVuY3Rpb24gQ2FyZERpc21pc3MoaXRlbSkge1xyXG4gICAgICAgICAgICB2YXIgRVZFTlRfUkVNT1ZFID0gJ2NhcmQucmVtb3ZlJztcclxuICAgICAgICAgICAgdmFyIEVWRU5UX1JFTU9WRUQgPSAnY2FyZC5yZW1vdmVkJztcclxuXHJcbiAgICAgICAgICAgIHRoaXMuaXRlbSA9IGl0ZW07XHJcbiAgICAgICAgICAgIHRoaXMuY2FyZFBhcmVudCA9IGdldENhcmRQYXJlbnQodGhpcy5pdGVtKTtcclxuICAgICAgICAgICAgdGhpcy5yZW1vdmluZyA9IGZhbHNlOyAvLyBwcmV2ZW50cyBkb3VibGUgZXhlY3V0aW9uXHJcblxyXG4gICAgICAgICAgICB0aGlzLmNsaWNrSGFuZGxlciA9IGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgICAgIGlmICh0aGlzLnJlbW92aW5nKSByZXR1cm47XHJcbiAgICAgICAgICAgICAgICB0aGlzLnJlbW92aW5nID0gdHJ1ZTtcclxuICAgICAgICAgICAgICAgIC8vIHBhc3MgY2FsbGJhY2tzIHZpYSBldmVudC5kZXRhaWwgdG8gY29uZmlybS9jYW5jZWwgdGhlIHJlbW92YWxcclxuICAgICAgICAgICAgICAgIHRyaWdnZXJFdmVudChFVkVOVF9SRU1PVkUsIHRoaXMuY2FyZFBhcmVudCwge1xyXG4gICAgICAgICAgICAgICAgICAgIGNvbmZpcm06IHRoaXMuY29uZmlybS5iaW5kKHRoaXMpLFxyXG4gICAgICAgICAgICAgICAgICAgIGNhbmNlbDogdGhpcy5jYW5jZWwuYmluZCh0aGlzKVxyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgdGhpcy5jb25maXJtID0gZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICB0aGlzLmFuaW1hdGUodGhpcy5jYXJkUGFyZW50LCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgICAgICAgICB0cmlnZ2VyRXZlbnQoRVZFTlRfUkVNT1ZFRCwgdGhpcy5jYXJkUGFyZW50KTtcclxuICAgICAgICAgICAgICAgICAgICB0aGlzLnJlbW92ZSh0aGlzLmNhcmRQYXJlbnQpO1xyXG4gICAgICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB0aGlzLmNhbmNlbCA9IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgdGhpcy5yZW1vdmluZyA9IGZhbHNlO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIHRoaXMuYW5pbWF0ZSA9IGZ1bmN0aW9uKGl0ZW0sIGNiKSB7XHJcbiAgICAgICAgICAgICAgICBpZiAoJ29uYW5pbWF0aW9uZW5kJyBpbiB3aW5kb3cpIHsgLy8gYW5pbWF0aW9uIHN1cHBvcnRlZFxyXG4gICAgICAgICAgICAgICAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcignYW5pbWF0aW9uZW5kJywgY2IuYmluZCh0aGlzKSlcclxuICAgICAgICAgICAgICAgICAgICBpdGVtLmNsYXNzTmFtZSArPSAnIGFuaW1hdGVkIGJvdW5jZU91dCc7IC8vIHJlcXVpcmVzIGFuaW1hdGUuY3NzXHJcbiAgICAgICAgICAgICAgICB9IGVsc2UgY2IuY2FsbCh0aGlzKSAvLyBubyBhbmltYXRpb24sIGp1c3QgcmVtb3ZlXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgdGhpcy5yZW1vdmUgPSBmdW5jdGlvbihpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBpdGVtLnBhcmVudE5vZGUucmVtb3ZlQ2hpbGQoaXRlbSk7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgLy8gYXR0YWNoIGxpc3RlbmVyXHJcbiAgICAgICAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLmNsaWNrSGFuZGxlci5iaW5kKHRoaXMpLCBmYWxzZSlcclxuICAgICAgICB9XHJcbiAgICB9XHJcblxyXG5cclxuICAgIC8qKlxyXG4gICAgICogQ29sbGFwc2VkIGNhcmRzXHJcbiAgICAgKiBbZGF0YS10b29sPVwiY2FyZC1jb2xsYXBzZVwiXVxyXG4gICAgICogW2RhdGEtc3RhcnQtY29sbGFwc2VkXVxyXG4gICAgICovXHJcbiAgICBmdW5jdGlvbiBpbml0Q2FyZENvbGxhcHNlKCkge1xyXG4gICAgICAgIHZhciBjYXJkdG9vbFNlbGVjdG9yID0gJ1tkYXRhLXRvb2w9XCJjYXJkLWNvbGxhcHNlXCJdJztcclxuICAgICAgICB2YXIgY2FyZExpc3QgPSBbXS5zbGljZS5jYWxsKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoY2FyZHRvb2xTZWxlY3RvcikpXHJcblxyXG4gICAgICAgIGNhcmRMaXN0LmZvckVhY2goZnVuY3Rpb24oaXRlbSkge1xyXG4gICAgICAgICAgICB2YXIgaW5pdGlhbFN0YXRlID0gaXRlbS5oYXNBdHRyaWJ1dGUoJ2RhdGEtc3RhcnQtY29sbGFwc2VkJylcclxuICAgICAgICAgICAgbmV3IENhcmRDb2xsYXBzZShpdGVtLCBpbml0aWFsU3RhdGUpO1xyXG4gICAgICAgIH0pXHJcblxyXG4gICAgICAgIGZ1bmN0aW9uIENhcmRDb2xsYXBzZShpdGVtLCBzdGFydENvbGxhcHNlZCkge1xyXG4gICAgICAgICAgICB2YXIgRVZFTlRfU0hPVyA9ICdjYXJkLmNvbGxhcHNlLnNob3cnO1xyXG4gICAgICAgICAgICB2YXIgRVZFTlRfSElERSA9ICdjYXJkLmNvbGxhcHNlLmhpZGUnO1xyXG5cclxuICAgICAgICAgICAgdGhpcy5zdGF0ZSA9IHRydWU7IC8vIHRydWUgLT4gc2hvdyAvIGZhbHNlIC0+IGhpZGVcclxuICAgICAgICAgICAgdGhpcy5pdGVtID0gaXRlbTtcclxuICAgICAgICAgICAgdGhpcy5jYXJkUGFyZW50ID0gZ2V0Q2FyZFBhcmVudCh0aGlzLml0ZW0pO1xyXG4gICAgICAgICAgICB0aGlzLndyYXBwZXIgPSB0aGlzLmNhcmRQYXJlbnQucXVlcnlTZWxlY3RvcignLmNhcmQtd3JhcHBlcicpO1xyXG5cclxuICAgICAgICAgICAgdGhpcy50b2dnbGVDb2xsYXBzZSA9IGZ1bmN0aW9uKGFjdGlvbikge1xyXG4gICAgICAgICAgICAgICAgdHJpZ2dlckV2ZW50KGFjdGlvbiA/IEVWRU5UX1NIT1cgOiBFVkVOVF9ISURFLCB0aGlzLmNhcmRQYXJlbnQpXHJcbiAgICAgICAgICAgICAgICB0aGlzLndyYXBwZXIuc3R5bGUubWF4SGVpZ2h0ID0gKGFjdGlvbiA/IHRoaXMud3JhcHBlci5zY3JvbGxIZWlnaHQgOiAwKSArICdweCdcclxuICAgICAgICAgICAgICAgIHRoaXMuc3RhdGUgPSBhY3Rpb247XHJcbiAgICAgICAgICAgICAgICB0aGlzLnVwZGF0ZUljb24oYWN0aW9uKVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIHRoaXMudXBkYXRlSWNvbiA9IGZ1bmN0aW9uKGFjdGlvbikge1xyXG4gICAgICAgICAgICAgICAgdGhpcy5pdGVtLmZpcnN0RWxlbWVudENoaWxkLmNsYXNzTmFtZSA9IGFjdGlvbiA/ICdmYSBmYS1taW51cycgOiAnZmEgZmEtcGx1cydcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB0aGlzLmNsaWNrSGFuZGxlciA9IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgdGhpcy50b2dnbGVDb2xsYXBzZSghdGhpcy5zdGF0ZSk7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgdGhpcy5pbml0U3R5bGVzID0gZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICB0aGlzLndyYXBwZXIuc3R5bGUubWF4SGVpZ2h0ID0gdGhpcy53cmFwcGVyLnNjcm9sbEhlaWdodCArICdweCc7XHJcbiAgICAgICAgICAgICAgICB0aGlzLndyYXBwZXIuc3R5bGUudHJhbnNpdGlvbiA9ICdtYXgtaGVpZ2h0IDAuNXMnO1xyXG4gICAgICAgICAgICAgICAgdGhpcy53cmFwcGVyLnN0eWxlLm92ZXJmbG93ID0gJ2hpZGRlbic7XHJcbiAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgIC8vIHByZXBhcmUgc3R5bGVzIGZvciBjb2xsYXBzZSBhbmltYXRpb25cclxuICAgICAgICAgICAgdGhpcy5pbml0U3R5bGVzKClcclxuICAgICAgICAgICAgLy8gc2V0IGluaXRpYWwgc3RhdGUgaWYgcHJvdmlkZWRcclxuICAgICAgICAgICAgaWYgKHN0YXJ0Q29sbGFwc2VkKSB7XHJcbiAgICAgICAgICAgICAgICB0aGlzLnRvZ2dsZUNvbGxhcHNlKGZhbHNlKVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIC8vIGF0dGFjaCBsaXN0ZW5lclxyXG4gICAgICAgICAgICB0aGlzLml0ZW0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLmNsaWNrSGFuZGxlci5iaW5kKHRoaXMpLCBmYWxzZSlcclxuXHJcbiAgICAgICAgfVxyXG4gICAgfVxyXG5cclxuXHJcbiAgICAvKipcclxuICAgICAqIFJlZnJlc2ggY2FyZHNcclxuICAgICAqIFtkYXRhLXRvb2w9XCJjYXJkLXJlZnJlc2hcIl1cclxuICAgICAqIFtkYXRhLXNwaW5uZXI9XCJzdGFuZGFyZFwiXVxyXG4gICAgICovXHJcbiAgICBmdW5jdGlvbiBpbml0Q2FyZFJlZnJlc2goKSB7XHJcblxyXG4gICAgICAgIHZhciBjYXJkdG9vbFNlbGVjdG9yID0gJ1tkYXRhLXRvb2w9XCJjYXJkLXJlZnJlc2hcIl0nO1xyXG4gICAgICAgIHZhciBjYXJkTGlzdCA9IFtdLnNsaWNlLmNhbGwoZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChjYXJkdG9vbFNlbGVjdG9yKSlcclxuXHJcbiAgICAgICAgY2FyZExpc3QuZm9yRWFjaChmdW5jdGlvbihpdGVtKSB7XHJcbiAgICAgICAgICAgIG5ldyBDYXJkUmVmcmVzaChpdGVtKTtcclxuICAgICAgICB9KVxyXG5cclxuICAgICAgICBmdW5jdGlvbiBDYXJkUmVmcmVzaChpdGVtKSB7XHJcbiAgICAgICAgICAgIHZhciBFVkVOVF9SRUZSRVNIID0gJ2NhcmQucmVmcmVzaCc7XHJcbiAgICAgICAgICAgIHZhciBXSElSTF9DTEFTUyA9ICd3aGlybCc7XHJcbiAgICAgICAgICAgIHZhciBERUZBVUxUX1NQSU5ORVIgPSAnc3RhbmRhcmQnXHJcblxyXG4gICAgICAgICAgICB0aGlzLml0ZW0gPSBpdGVtO1xyXG4gICAgICAgICAgICB0aGlzLmNhcmRQYXJlbnQgPSBnZXRDYXJkUGFyZW50KHRoaXMuaXRlbSlcclxuICAgICAgICAgICAgdGhpcy5zcGlubmVyID0gKCh0aGlzLml0ZW0uZGF0YXNldCB8fCB7fSkuc3Bpbm5lciB8fCBERUZBVUxUX1NQSU5ORVIpLnNwbGl0KCcgJyk7IC8vIHN1cHBvcnQgc3BhY2Ugc2VwYXJhdGVkIGNsYXNzZXNcclxuXHJcbiAgICAgICAgICAgIHRoaXMucmVmcmVzaCA9IGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgICAgIHZhciBjYXJkID0gdGhpcy5jYXJkUGFyZW50O1xyXG4gICAgICAgICAgICAgICAgLy8gc3RhcnQgc2hvd2luZyB0aGUgc3Bpbm5lclxyXG4gICAgICAgICAgICAgICAgdGhpcy5zaG93U3Bpbm5lcihjYXJkLCB0aGlzLnNwaW5uZXIpXHJcbiAgICAgICAgICAgICAgICAvLyBhdHRhY2ggYXMgcHVibGljIG1ldGhvZFxyXG4gICAgICAgICAgICAgICAgY2FyZC5yZW1vdmVTcGlubmVyID0gdGhpcy5yZW1vdmVTcGlubmVyLmJpbmQodGhpcyk7XHJcbiAgICAgICAgICAgICAgICAvLyBUcmlnZ2VyIHRoZSBldmVudCBhbmQgc2VuZCB0aGUgY2FyZFxyXG4gICAgICAgICAgICAgICAgdHJpZ2dlckV2ZW50KEVWRU5UX1JFRlJFU0gsIGNhcmQsIHsgY2FyZDogY2FyZCB9KTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB0aGlzLnNob3dTcGlubmVyID0gZnVuY3Rpb24oY2FyZCwgc3Bpbm5lcikge1xyXG4gICAgICAgICAgICAgICAgY2FyZC5jbGFzc0xpc3QuYWRkKFdISVJMX0NMQVNTKTtcclxuICAgICAgICAgICAgICAgIHNwaW5uZXIuZm9yRWFjaChmdW5jdGlvbihzKSB7IGNhcmQuY2xhc3NMaXN0LmFkZChzKSB9KVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIHRoaXMucmVtb3ZlU3Bpbm5lciA9IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgdGhpcy5jYXJkUGFyZW50LmNsYXNzTGlzdC5yZW1vdmUoV0hJUkxfQ0xBU1MpO1xyXG4gICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICAvLyBhdHRhY2ggbGlzdGVuZXJcclxuICAgICAgICAgICAgdGhpcy5pdGVtLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdGhpcy5yZWZyZXNoLmJpbmQodGhpcyksIGZhbHNlKVxyXG5cclxuICAgICAgICB9XHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIEdMT0JBTCBDT05TVEFOVFNcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuXHJcbiAgICB3aW5kb3cuQVBQX0NPTE9SUyA9IHtcclxuICAgICAgICAncHJpbWFyeSc6ICAgICAgICAgICAgICAgICcjNWQ5Y2VjJyxcclxuICAgICAgICAnc3VjY2Vzcyc6ICAgICAgICAgICAgICAgICcjMjdjMjRjJyxcclxuICAgICAgICAnaW5mbyc6ICAgICAgICAgICAgICAgICAgICcjMjNiN2U1JyxcclxuICAgICAgICAnd2FybmluZyc6ICAgICAgICAgICAgICAgICcjZmY5MDJiJyxcclxuICAgICAgICAnZGFuZ2VyJzogICAgICAgICAgICAgICAgICcjZjA1MDUwJyxcclxuICAgICAgICAnaW52ZXJzZSc6ICAgICAgICAgICAgICAgICcjMTMxZTI2JyxcclxuICAgICAgICAnZ3JlZW4nOiAgICAgICAgICAgICAgICAgICcjMzdiYzliJyxcclxuICAgICAgICAncGluayc6ICAgICAgICAgICAgICAgICAgICcjZjUzMmU1JyxcclxuICAgICAgICAncHVycGxlJzogICAgICAgICAgICAgICAgICcjNzI2NmJhJyxcclxuICAgICAgICAnZGFyayc6ICAgICAgICAgICAgICAgICAgICcjM2EzZjUxJyxcclxuICAgICAgICAneWVsbG93JzogICAgICAgICAgICAgICAgICcjZmFkNzMyJyxcclxuICAgICAgICAnZ3JheS1kYXJrZXInOiAgICAgICAgICAgICcjMjMyNzM1JyxcclxuICAgICAgICAnZ3JheS1kYXJrJzogICAgICAgICAgICAgICcjM2EzZjUxJyxcclxuICAgICAgICAnZ3JheSc6ICAgICAgICAgICAgICAgICAgICcjZGRlNmU5JyxcclxuICAgICAgICAnZ3JheS1saWdodCc6ICAgICAgICAgICAgICcjZTRlYWVjJyxcclxuICAgICAgICAnZ3JheS1saWdodGVyJzogICAgICAgICAgICcjZWRmMWYyJ1xyXG4gICAgfTtcclxuXHJcbiAgICB3aW5kb3cuQVBQX01FRElBUVVFUlkgPSB7XHJcbiAgICAgICAgJ2Rlc2t0b3BMRyc6ICAgICAgICAgICAgIDEyMDAsXHJcbiAgICAgICAgJ2Rlc2t0b3AnOiAgICAgICAgICAgICAgICA5OTIsXHJcbiAgICAgICAgJ3RhYmxldCc6ICAgICAgICAgICAgICAgICA3NjgsXHJcbiAgICAgICAgJ21vYmlsZSc6ICAgICAgICAgICAgICAgICA0ODBcclxuICAgIH07XHJcblxyXG59KSgpOyIsIi8vIEZVTExTQ1JFRU5cclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRTY3JlZW5GdWxsKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0U2NyZWVuRnVsbCgpIHtcclxuICAgICAgICBpZiAodHlwZW9mIHNjcmVlbmZ1bGwgPT09ICd1bmRlZmluZWQnKSByZXR1cm47XHJcblxyXG4gICAgICAgIHZhciAkZG9jID0gJChkb2N1bWVudCk7XHJcbiAgICAgICAgdmFyICRmc1RvZ2dsZXIgPSAkKCdbZGF0YS10b2dnbGUtZnVsbHNjcmVlbl0nKTtcclxuXHJcbiAgICAgICAgLy8gTm90IHN1cHBvcnRlZCB1bmRlciBJRVxyXG4gICAgICAgIHZhciB1YSA9IHdpbmRvdy5uYXZpZ2F0b3IudXNlckFnZW50O1xyXG4gICAgICAgIGlmICh1YS5pbmRleE9mKFwiTVNJRSBcIikgPiAwIHx8ICEhdWEubWF0Y2goL1RyaWRlbnQuKnJ2XFw6MTFcXC4vKSkge1xyXG4gICAgICAgICAgICAkZnNUb2dnbGVyLmFkZENsYXNzKCdkLW5vbmUnKTsgLy8gaGlkZSBlbGVtZW50XHJcbiAgICAgICAgICAgIHJldHVybjsgLy8gYW5kIGFib3J0XHJcbiAgICAgICAgfVxyXG5cclxuICAgICAgICAkZnNUb2dnbGVyLm9uKCdjbGljaycsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG5cclxuICAgICAgICAgICAgaWYgKHNjcmVlbmZ1bGwuZW5hYmxlZCkge1xyXG5cclxuICAgICAgICAgICAgICAgIHNjcmVlbmZ1bGwudG9nZ2xlKCk7XHJcblxyXG4gICAgICAgICAgICAgICAgLy8gU3dpdGNoIGljb24gaW5kaWNhdG9yXHJcbiAgICAgICAgICAgICAgICB0b2dnbGVGU0ljb24oJGZzVG9nZ2xlcik7XHJcblxyXG4gICAgICAgICAgICB9IGVsc2Uge1xyXG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coJ0Z1bGxzY3JlZW4gbm90IGVuYWJsZWQnKTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICBpZiAoc2NyZWVuZnVsbC5yYXcgJiYgc2NyZWVuZnVsbC5yYXcuZnVsbHNjcmVlbmNoYW5nZSlcclxuICAgICAgICAgICAgJGRvYy5vbihzY3JlZW5mdWxsLnJhdy5mdWxsc2NyZWVuY2hhbmdlLCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgICAgIHRvZ2dsZUZTSWNvbigkZnNUb2dnbGVyKTtcclxuICAgICAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIGZ1bmN0aW9uIHRvZ2dsZUZTSWNvbigkZWxlbWVudCkge1xyXG4gICAgICAgICAgICBpZiAoc2NyZWVuZnVsbC5pc0Z1bGxzY3JlZW4pXHJcbiAgICAgICAgICAgICAgICAkZWxlbWVudC5jaGlsZHJlbignZW0nKS5yZW1vdmVDbGFzcygnZmEtZXhwYW5kJykuYWRkQ2xhc3MoJ2ZhLWNvbXByZXNzJyk7XHJcbiAgICAgICAgICAgIGVsc2VcclxuICAgICAgICAgICAgICAgICRlbGVtZW50LmNoaWxkcmVuKCdlbScpLnJlbW92ZUNsYXNzKCdmYS1jb21wcmVzcycpLmFkZENsYXNzKCdmYS1leHBhbmQnKTtcclxuICAgICAgICB9XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBMT0FEIENVU1RPTSBDU1NcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRMb2FkQ1NTKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0TG9hZENTUygpIHtcclxuXHJcbiAgICAgICAgJCgnW2RhdGEtbG9hZC1jc3NdJykub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkge1xyXG5cclxuICAgICAgICAgICAgdmFyIGVsZW1lbnQgPSAkKHRoaXMpO1xyXG5cclxuICAgICAgICAgICAgaWYgKGVsZW1lbnQuaXMoJ2EnKSlcclxuICAgICAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcclxuXHJcbiAgICAgICAgICAgIHZhciB1cmkgPSBlbGVtZW50LmRhdGEoJ2xvYWRDc3MnKSxcclxuICAgICAgICAgICAgICAgIGxpbms7XHJcblxyXG4gICAgICAgICAgICBpZiAodXJpKSB7XHJcbiAgICAgICAgICAgICAgICBsaW5rID0gY3JlYXRlTGluayh1cmkpO1xyXG4gICAgICAgICAgICAgICAgaWYgKCFsaW5rKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgJC5lcnJvcignRXJyb3IgY3JlYXRpbmcgc3R5bGVzaGVldCBsaW5rIGVsZW1lbnQuJyk7XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICAgICAkLmVycm9yKCdObyBzdHlsZXNoZWV0IGxvY2F0aW9uIGRlZmluZWQuJyk7XHJcbiAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgfSk7XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gY3JlYXRlTGluayh1cmkpIHtcclxuICAgICAgICB2YXIgbGlua0lkID0gJ2F1dG9sb2FkZWQtc3R5bGVzaGVldCcsXHJcbiAgICAgICAgICAgIG9sZExpbmsgPSAkKCcjJyArIGxpbmtJZCkuYXR0cignaWQnLCBsaW5rSWQgKyAnLW9sZCcpO1xyXG5cclxuICAgICAgICAkKCdoZWFkJykuYXBwZW5kKCQoJzxsaW5rLz4nKS5hdHRyKHtcclxuICAgICAgICAgICAgJ2lkJzogbGlua0lkLFxyXG4gICAgICAgICAgICAncmVsJzogJ3N0eWxlc2hlZXQnLFxyXG4gICAgICAgICAgICAnaHJlZic6IHVyaVxyXG4gICAgICAgIH0pKTtcclxuXHJcbiAgICAgICAgaWYgKG9sZExpbmsubGVuZ3RoKSB7XHJcbiAgICAgICAgICAgIG9sZExpbmsucmVtb3ZlKCk7XHJcbiAgICAgICAgfVxyXG5cclxuICAgICAgICByZXR1cm4gJCgnIycgKyBsaW5rSWQpO1xyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBUUkFOU0xBVElPTlxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFRyYW5zbGF0aW9uKTtcclxuXHJcblxyXG4gICAgdmFyIHBhdGhQcmVmaXggPSAnL0NvbnRlbnQvaTE4bic7IC8vIGZvbGRlciBvZiBqc29uIGZpbGVzXHJcbiAgICB2YXIgU1RPUkFHRUtFWSA9ICdqcS1hcHBMYW5nJztcclxuICAgIHZhciBzYXZlZExhbmd1YWdlID0gU3RvcmFnZXMubG9jYWxTdG9yYWdlLmdldChTVE9SQUdFS0VZKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0VHJhbnNsYXRpb24oKSB7XHJcbiAgICAgICAgaTE4bmV4dFxyXG4gICAgICAgICAgICAudXNlKGkxOG5leHRYSFJCYWNrZW5kKVxyXG4gICAgICAgICAgICAvLyAudXNlKExhbmd1YWdlRGV0ZWN0b3IpXHJcbiAgICAgICAgICAgIC5pbml0KHtcclxuICAgICAgICAgICAgICAgIGZhbGxiYWNrTG5nOiBzYXZlZExhbmd1YWdlIHx8ICdlbicsXHJcbiAgICAgICAgICAgICAgICBiYWNrZW5kOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgbG9hZFBhdGg6IHBhdGhQcmVmaXggKyAnL3t7bnN9fS17e2xuZ319Lmpzb24nLFxyXG4gICAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICAgIG5zOiBbJ3NpdGUnXSxcclxuICAgICAgICAgICAgICAgIGRlZmF1bHROUzogJ3NpdGUnLFxyXG4gICAgICAgICAgICAgICAgZGVidWc6IGZhbHNlXHJcbiAgICAgICAgICAgIH0sIGZ1bmN0aW9uKGVyciwgdCkge1xyXG4gICAgICAgICAgICAgICAgLy8gaW5pdGlhbGl6ZSBlbGVtZW50c1xyXG4gICAgICAgICAgICAgICAgYXBwbHlUcmFubGF0aW9ucygpO1xyXG4gICAgICAgICAgICAgICAgLy8gbGlzdGVuIHRvIGxhbmd1YWdlIGNoYW5nZXNcclxuICAgICAgICAgICAgICAgIGF0dGFjaENoYW5nZUxpc3RlbmVyKCk7XHJcbiAgICAgICAgICAgIH0pXHJcblxyXG4gICAgICAgIGZ1bmN0aW9uIGFwcGx5VHJhbmxhdGlvbnMoKSB7XHJcbiAgICAgICAgICAgIHZhciBsaXN0ID0gW10uc2xpY2UuY2FsbChkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1sb2NhbGl6ZV0nKSlcclxuICAgICAgICAgICAgbGlzdC5mb3JFYWNoKGZ1bmN0aW9uKGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIHZhciBrZXkgPSBpdGVtLmdldEF0dHJpYnV0ZSgnZGF0YS1sb2NhbGl6ZScpXHJcbiAgICAgICAgICAgICAgICBpZiAoaTE4bmV4dC5leGlzdHMoa2V5KSkgaXRlbS5pbm5lckhUTUwgPSBpMThuZXh0LnQoa2V5KTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9XHJcblxyXG4gICAgICAgIGZ1bmN0aW9uIGF0dGFjaENoYW5nZUxpc3RlbmVyKCkge1xyXG4gICAgICAgICAgICB2YXIgbGlzdCA9IFtdLnNsaWNlLmNhbGwoZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtc2V0LWxhbmddJykpXHJcbiAgICAgICAgICAgIGxpc3QuZm9yRWFjaChmdW5jdGlvbihpdGVtKSB7XHJcblxyXG4gICAgICAgICAgICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgICAgICAgICBpZiAoZS50YXJnZXQudGFnTmFtZSA9PT0gJ0EnKSBlLnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgICAgICAgICAgICAgICAgdmFyIGxhbmcgPSBpdGVtLmdldEF0dHJpYnV0ZSgnZGF0YS1zZXQtbGFuZycpXHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKGxhbmcpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgaTE4bmV4dC5jaGFuZ2VMYW5ndWFnZShsYW5nLCBmdW5jdGlvbihlcnIpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmIChlcnIpIGNvbnNvbGUubG9nKGVycilcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGVsc2Uge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGFwcGx5VHJhbmxhdGlvbnMoKTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBTdG9yYWdlcy5sb2NhbFN0b3JhZ2Uuc2V0KFNUT1JBR0VLRVksIGxhbmcpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICAgICAgYWN0aXZhdGVEcm9wZG93bihpdGVtKVxyXG4gICAgICAgICAgICAgICAgfSk7XHJcblxyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH1cclxuXHJcbiAgICAgICAgZnVuY3Rpb24gYWN0aXZhdGVEcm9wZG93bihpdGVtKSB7XHJcbiAgICAgICAgICAgIGlmIChpdGVtLmNsYXNzTGlzdC5jb250YWlucygnZHJvcGRvd24taXRlbScpKSB7XHJcbiAgICAgICAgICAgICAgICBpdGVtLnBhcmVudEVsZW1lbnQucHJldmlvdXNFbGVtZW50U2libGluZy5pbm5lckhUTUwgPSBpdGVtLmlubmVySFRNTDtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH1cclxuXHJcbiAgICB9XHJcblxyXG5cclxufSkoKTsiLCIvLyBOQVZCQVIgU0VBUkNIXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0TmF2YmFyU2VhcmNoKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0TmF2YmFyU2VhcmNoKCkge1xyXG5cclxuICAgICAgICB2YXIgbmF2U2VhcmNoID0gbmV3IG5hdmJhclNlYXJjaElucHV0KCk7XHJcblxyXG4gICAgICAgIC8vIE9wZW4gc2VhcmNoIGlucHV0XHJcbiAgICAgICAgdmFyICRzZWFyY2hPcGVuID0gJCgnW2RhdGEtc2VhcmNoLW9wZW5dJyk7XHJcblxyXG4gICAgICAgICRzZWFyY2hPcGVuXHJcbiAgICAgICAgICAgIC5vbignY2xpY2snLCBmdW5jdGlvbihlKSB7IGUuc3RvcFByb3BhZ2F0aW9uKCk7IH0pXHJcbiAgICAgICAgICAgIC5vbignY2xpY2snLCBuYXZTZWFyY2gudG9nZ2xlKTtcclxuXHJcbiAgICAgICAgLy8gQ2xvc2Ugc2VhcmNoIGlucHV0XHJcbiAgICAgICAgdmFyICRzZWFyY2hEaXNtaXNzID0gJCgnW2RhdGEtc2VhcmNoLWRpc21pc3NdJyk7XHJcbiAgICAgICAgdmFyIGlucHV0U2VsZWN0b3IgPSAnLm5hdmJhci1mb3JtIGlucHV0W3R5cGU9XCJ0ZXh0XCJdJztcclxuXHJcbiAgICAgICAgJChpbnB1dFNlbGVjdG9yKVxyXG4gICAgICAgICAgICAub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkgeyBlLnN0b3BQcm9wYWdhdGlvbigpOyB9KVxyXG4gICAgICAgICAgICAub24oJ2tleXVwJywgZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICAgICAgaWYgKGUua2V5Q29kZSA9PSAyNykgLy8gRVNDXHJcbiAgICAgICAgICAgICAgICAgICAgbmF2U2VhcmNoLmRpc21pc3MoKTtcclxuICAgICAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIGNsaWNrIGFueXdoZXJlIGNsb3NlcyB0aGUgc2VhcmNoXHJcbiAgICAgICAgJChkb2N1bWVudCkub24oJ2NsaWNrJywgbmF2U2VhcmNoLmRpc21pc3MpO1xyXG4gICAgICAgIC8vIGRpc21pc3NhYmxlIG9wdGlvbnNcclxuICAgICAgICAkc2VhcmNoRGlzbWlzc1xyXG4gICAgICAgICAgICAub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkgeyBlLnN0b3BQcm9wYWdhdGlvbigpOyB9KVxyXG4gICAgICAgICAgICAub24oJ2NsaWNrJywgbmF2U2VhcmNoLmRpc21pc3MpO1xyXG5cclxuICAgIH1cclxuXHJcbiAgICB2YXIgbmF2YmFyU2VhcmNoSW5wdXQgPSBmdW5jdGlvbigpIHtcclxuICAgICAgICB2YXIgbmF2YmFyRm9ybVNlbGVjdG9yID0gJ2Zvcm0ubmF2YmFyLWZvcm0nO1xyXG4gICAgICAgIHJldHVybiB7XHJcbiAgICAgICAgICAgIHRvZ2dsZTogZnVuY3Rpb24oKSB7XHJcblxyXG4gICAgICAgICAgICAgICAgdmFyIG5hdmJhckZvcm0gPSAkKG5hdmJhckZvcm1TZWxlY3Rvcik7XHJcblxyXG4gICAgICAgICAgICAgICAgbmF2YmFyRm9ybS50b2dnbGVDbGFzcygnb3BlbicpO1xyXG5cclxuICAgICAgICAgICAgICAgIHZhciBpc09wZW4gPSBuYXZiYXJGb3JtLmhhc0NsYXNzKCdvcGVuJyk7XHJcblxyXG4gICAgICAgICAgICAgICAgbmF2YmFyRm9ybS5maW5kKCdpbnB1dCcpW2lzT3BlbiA/ICdmb2N1cycgOiAnYmx1ciddKCk7XHJcblxyXG4gICAgICAgICAgICB9LFxyXG5cclxuICAgICAgICAgICAgZGlzbWlzczogZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICAkKG5hdmJhckZvcm1TZWxlY3RvcilcclxuICAgICAgICAgICAgICAgICAgICAucmVtb3ZlQ2xhc3MoJ29wZW4nKSAvLyBDbG9zZSBjb250cm9sXHJcbiAgICAgICAgICAgICAgICAgICAgLmZpbmQoJ2lucHV0W3R5cGU9XCJ0ZXh0XCJdJykuYmx1cigpIC8vIHJlbW92ZSBmb2N1c1xyXG4gICAgICAgICAgICAgICAgLy8gLnZhbCgnJykgICAgICAgICAgICAgICAgICAgIC8vIEVtcHR5IGlucHV0XHJcbiAgICAgICAgICAgICAgICA7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9O1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gTk9XIFRJTUVSXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0Tm93VGltZXIpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXROb3dUaW1lcigpIHtcclxuXHJcbiAgICAgICAgaWYgKHR5cGVvZiBtb21lbnQgPT09ICd1bmRlZmluZWQnKSByZXR1cm47XHJcblxyXG4gICAgICAgICQoJ1tkYXRhLW5vd10nKS5lYWNoKGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICB2YXIgZWxlbWVudCA9ICQodGhpcyksXHJcbiAgICAgICAgICAgICAgICBmb3JtYXQgPSBlbGVtZW50LmRhdGEoJ2Zvcm1hdCcpO1xyXG5cclxuICAgICAgICAgICAgZnVuY3Rpb24gdXBkYXRlVGltZSgpIHtcclxuICAgICAgICAgICAgICAgIHZhciBkdCA9IG1vbWVudChuZXcgRGF0ZSgpKS5mb3JtYXQoZm9ybWF0KTtcclxuICAgICAgICAgICAgICAgIGVsZW1lbnQudGV4dChkdCk7XHJcbiAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgIHVwZGF0ZVRpbWUoKTtcclxuICAgICAgICAgICAgc2V0SW50ZXJ2YWwodXBkYXRlVGltZSwgMTAwMCk7XHJcblxyXG4gICAgICAgIH0pO1xyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBUb2dnbGUgUlRMIG1vZGUgZm9yIGRlbW9cclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0UlRMKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0UlRMKCkge1xyXG4gICAgICAgIHZhciBtYWluY3NzID0gJCgnI21haW5jc3MnKTtcclxuICAgICAgICB2YXIgYnNjc3MgPSAkKCcjYnNjc3MnKTtcclxuICAgICAgICAkKCcjY2hrLXJ0bCcpLm9uKCdjaGFuZ2UnLCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgLy8gYXBwIHJ0bCBjaGVja1xyXG4gICAgICAgICAgICBtYWluY3NzLmF0dHIoJ2hyZWYnLCB0aGlzLmNoZWNrZWQgPyAnL0NvbnRlbnQvY3NzL2FwcC1ydGwuY3NzJyA6ICcvQ29udGVudC9jc3MvYXBwLmNzcycpO1xyXG4gICAgICAgICAgICAvLyBib290c3RyYXAgcnRsIGNoZWNrXHJcbiAgICAgICAgICAgIGJzY3NzLmF0dHIoJ2hyZWYnLCB0aGlzLmNoZWNrZWQgPyAnL0NvbnRlbnQvY3NzL2Jvb3RzdHJhcC1ydGwuY3NzJyA6ICcvQ29udGVudC9jc3MvYm9vdHN0cmFwLmNzcycpO1xyXG4gICAgICAgIH0pO1xyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBTSURFQkFSXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFNpZGViYXIpO1xyXG5cclxuICAgIHZhciAkaHRtbDtcclxuICAgIHZhciAkYm9keTtcclxuICAgIHZhciAkc2lkZWJhcjtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0U2lkZWJhcigpIHtcclxuXHJcbiAgICAgICAgJGh0bWwgPSAkKCdodG1sJyk7XHJcbiAgICAgICAgJGJvZHkgPSAkKCdib2R5Jyk7XHJcbiAgICAgICAgJHNpZGViYXIgPSAkKCcuc2lkZWJhcicpO1xyXG5cclxuICAgICAgICAvLyBBVVRPQ09MTEFQU0UgSVRFTVNcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuICAgICAgICB2YXIgc2lkZWJhckNvbGxhcHNlID0gJHNpZGViYXIuZmluZCgnLmNvbGxhcHNlJyk7XHJcbiAgICAgICAgc2lkZWJhckNvbGxhcHNlLm9uKCdzaG93LmJzLmNvbGxhcHNlJywgZnVuY3Rpb24oZXZlbnQpIHtcclxuXHJcbiAgICAgICAgICAgIGV2ZW50LnN0b3BQcm9wYWdhdGlvbigpO1xyXG4gICAgICAgICAgICBpZiAoJCh0aGlzKS5wYXJlbnRzKCcuY29sbGFwc2UnKS5sZW5ndGggPT09IDApXHJcbiAgICAgICAgICAgICAgICBzaWRlYmFyQ29sbGFwc2UuZmlsdGVyKCcuc2hvdycpLmNvbGxhcHNlKCdoaWRlJyk7XHJcblxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAvLyBTSURFQkFSIEFDVElWRSBTVEFURVxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgIC8vIEZpbmQgY3VycmVudCBhY3RpdmUgaXRlbVxyXG4gICAgICAgIHZhciBjdXJyZW50SXRlbSA9ICQoJy5zaWRlYmFyIC5hY3RpdmUnKS5wYXJlbnRzKCdsaScpO1xyXG5cclxuICAgICAgICAvLyBob3ZlciBtb2RlIGRvbid0IHRyeSB0byBleHBhbmQgYWN0aXZlIGNvbGxhcHNlXHJcbiAgICAgICAgaWYgKCF1c2VBc2lkZUhvdmVyKCkpXHJcbiAgICAgICAgICAgIGN1cnJlbnRJdGVtXHJcbiAgICAgICAgICAgIC5hZGRDbGFzcygnYWN0aXZlJykgLy8gYWN0aXZhdGUgdGhlIHBhcmVudFxyXG4gICAgICAgICAgICAuY2hpbGRyZW4oJy5jb2xsYXBzZScpIC8vIGZpbmQgdGhlIGNvbGxhcHNlXHJcbiAgICAgICAgICAgIC5jb2xsYXBzZSgnc2hvdycpOyAvLyBhbmQgc2hvdyBpdFxyXG5cclxuICAgICAgICAvLyByZW1vdmUgdGhpcyBpZiB5b3UgdXNlIG9ubHkgY29sbGFwc2libGUgc2lkZWJhciBpdGVtc1xyXG4gICAgICAgICRzaWRlYmFyLmZpbmQoJ2xpID4gYSArIHVsJykub24oJ3Nob3cuYnMuY29sbGFwc2UnLCBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgIGlmICh1c2VBc2lkZUhvdmVyKCkpIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgLy8gU0lERUJBUiBDT0xMQVBTRUQgSVRFTSBIQU5ETEVSXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4gICAgICAgIHZhciBldmVudE5hbWUgPSBpc1RvdWNoKCkgPyAnY2xpY2snIDogJ21vdXNlZW50ZXInO1xyXG4gICAgICAgIHZhciBzdWJOYXYgPSAkKCk7XHJcbiAgICAgICAgJHNpZGViYXIuZmluZCgnLnNpZGViYXItbmF2ID4gbGknKS5vbihldmVudE5hbWUsIGZ1bmN0aW9uKGUpIHtcclxuXHJcbiAgICAgICAgICAgIGlmIChpc1NpZGViYXJDb2xsYXBzZWQoKSB8fCB1c2VBc2lkZUhvdmVyKCkpIHtcclxuXHJcbiAgICAgICAgICAgICAgICBzdWJOYXYudHJpZ2dlcignbW91c2VsZWF2ZScpO1xyXG4gICAgICAgICAgICAgICAgc3ViTmF2ID0gdG9nZ2xlTWVudUl0ZW0oJCh0aGlzKSk7XHJcblxyXG4gICAgICAgICAgICAgICAgLy8gVXNlZCB0byBkZXRlY3QgY2xpY2sgYW5kIHRvdWNoIGV2ZW50cyBvdXRzaWRlIHRoZSBzaWRlYmFyXHJcbiAgICAgICAgICAgICAgICBzaWRlYmFyQWRkQmFja2Ryb3AoKTtcclxuICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgdmFyIHNpZGViYXJBbnljbGlja0Nsb3NlID0gJHNpZGViYXIuZGF0YSgnc2lkZWJhckFueWNsaWNrQ2xvc2UnKTtcclxuXHJcbiAgICAgICAgLy8gQWxsb3dzIHRvIGNsb3NlXHJcbiAgICAgICAgaWYgKHR5cGVvZiBzaWRlYmFyQW55Y2xpY2tDbG9zZSAhPT0gJ3VuZGVmaW5lZCcpIHtcclxuXHJcbiAgICAgICAgICAgICQoJy53cmFwcGVyJykub24oJ2NsaWNrLnNpZGViYXInLCBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgICAgICAvLyBkb24ndCBjaGVjayBpZiBzaWRlYmFyIG5vdCB2aXNpYmxlXHJcbiAgICAgICAgICAgICAgICBpZiAoISRib2R5Lmhhc0NsYXNzKCdhc2lkZS10b2dnbGVkJykpIHJldHVybjtcclxuXHJcbiAgICAgICAgICAgICAgICB2YXIgJHRhcmdldCA9ICQoZS50YXJnZXQpO1xyXG4gICAgICAgICAgICAgICAgaWYgKCEkdGFyZ2V0LnBhcmVudHMoJy5hc2lkZS1jb250YWluZXInKS5sZW5ndGggJiYgLy8gaWYgbm90IGNoaWxkIG9mIHNpZGViYXJcclxuICAgICAgICAgICAgICAgICAgICAhJHRhcmdldC5pcygnI3VzZXItYmxvY2stdG9nZ2xlJykgJiYgLy8gdXNlciBibG9jayB0b2dnbGUgYW5jaG9yXHJcbiAgICAgICAgICAgICAgICAgICAgISR0YXJnZXQucGFyZW50KCkuaXMoJyN1c2VyLWJsb2NrLXRvZ2dsZScpIC8vIHVzZXIgYmxvY2sgdG9nZ2xlIGljb25cclxuICAgICAgICAgICAgICAgICkge1xyXG4gICAgICAgICAgICAgICAgICAgICRib2R5LnJlbW92ZUNsYXNzKCdhc2lkZS10b2dnbGVkJyk7XHJcbiAgICAgICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICB9KTtcclxuICAgICAgICB9XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gc2lkZWJhckFkZEJhY2tkcm9wKCkge1xyXG4gICAgICAgIHZhciAkYmFja2Ryb3AgPSAkKCc8ZGl2Lz4nLCB7ICdjbGFzcyc6ICdzaWRlYWJyLWJhY2tkcm9wJyB9KTtcclxuICAgICAgICAkYmFja2Ryb3AuaW5zZXJ0QWZ0ZXIoJy5hc2lkZS1jb250YWluZXInKS5vbihcImNsaWNrIG1vdXNlZW50ZXJcIiwgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHJlbW92ZUZsb2F0aW5nTmF2KCk7XHJcbiAgICAgICAgfSk7XHJcbiAgICB9XHJcblxyXG4gICAgLy8gT3BlbiB0aGUgY29sbGFwc2Ugc2lkZWJhciBzdWJtZW51IGl0ZW1zIHdoZW4gb24gdG91Y2ggZGV2aWNlc1xyXG4gICAgLy8gLSBkZXNrdG9wIG9ubHkgb3BlbnMgb24gaG92ZXJcclxuICAgIGZ1bmN0aW9uIHRvZ2dsZVRvdWNoSXRlbSgkZWxlbWVudCkge1xyXG4gICAgICAgICRlbGVtZW50XHJcbiAgICAgICAgICAgIC5zaWJsaW5ncygnbGknKVxyXG4gICAgICAgICAgICAucmVtb3ZlQ2xhc3MoJ29wZW4nKVxyXG4gICAgICAgICRlbGVtZW50XHJcbiAgICAgICAgICAgIC50b2dnbGVDbGFzcygnb3BlbicpO1xyXG4gICAgfVxyXG5cclxuICAgIC8vIEhhbmRsZXMgaG92ZXIgdG8gb3BlbiBpdGVtcyB1bmRlciBjb2xsYXBzZWQgbWVudVxyXG4gICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICAgIGZ1bmN0aW9uIHRvZ2dsZU1lbnVJdGVtKCRsaXN0SXRlbSkge1xyXG5cclxuICAgICAgICByZW1vdmVGbG9hdGluZ05hdigpO1xyXG5cclxuICAgICAgICB2YXIgdWwgPSAkbGlzdEl0ZW0uY2hpbGRyZW4oJ3VsJyk7XHJcblxyXG4gICAgICAgIGlmICghdWwubGVuZ3RoKSByZXR1cm4gJCgpO1xyXG4gICAgICAgIGlmICgkbGlzdEl0ZW0uaGFzQ2xhc3MoJ29wZW4nKSkge1xyXG4gICAgICAgICAgICB0b2dnbGVUb3VjaEl0ZW0oJGxpc3RJdGVtKTtcclxuICAgICAgICAgICAgcmV0dXJuICQoKTtcclxuICAgICAgICB9XHJcblxyXG4gICAgICAgIHZhciAkYXNpZGUgPSAkKCcuYXNpZGUtY29udGFpbmVyJyk7XHJcbiAgICAgICAgdmFyICRhc2lkZUlubmVyID0gJCgnLmFzaWRlLWlubmVyJyk7IC8vIGZvciB0b3Agb2Zmc2V0IGNhbGN1bGF0aW9uXHJcbiAgICAgICAgLy8gZmxvYXQgYXNpZGUgdXNlcyBleHRyYSBwYWRkaW5nIG9uIGFzaWRlXHJcbiAgICAgICAgdmFyIG1hciA9IHBhcnNlSW50KCRhc2lkZUlubmVyLmNzcygncGFkZGluZy10b3AnKSwgMCkgKyBwYXJzZUludCgkYXNpZGUuY3NzKCdwYWRkaW5nLXRvcCcpLCAwKTtcclxuXHJcbiAgICAgICAgdmFyIHN1Yk5hdiA9IHVsLmNsb25lKCkuYXBwZW5kVG8oJGFzaWRlKTtcclxuXHJcbiAgICAgICAgdG9nZ2xlVG91Y2hJdGVtKCRsaXN0SXRlbSk7XHJcblxyXG4gICAgICAgIHZhciBpdGVtVG9wID0gKCRsaXN0SXRlbS5wb3NpdGlvbigpLnRvcCArIG1hcikgLSAkc2lkZWJhci5zY3JvbGxUb3AoKTtcclxuICAgICAgICB2YXIgdndIZWlnaHQgPSBkb2N1bWVudC5ib2R5LmNsaWVudEhlaWdodDtcclxuXHJcbiAgICAgICAgc3ViTmF2XHJcbiAgICAgICAgICAgIC5hZGRDbGFzcygnbmF2LWZsb2F0aW5nJylcclxuICAgICAgICAgICAgLmNzcyh7XHJcbiAgICAgICAgICAgICAgICBwb3NpdGlvbjogaXNGaXhlZCgpID8gJ2ZpeGVkJyA6ICdhYnNvbHV0ZScsXHJcbiAgICAgICAgICAgICAgICB0b3A6IGl0ZW1Ub3AsXHJcbiAgICAgICAgICAgICAgICBib3R0b206IChzdWJOYXYub3V0ZXJIZWlnaHQodHJ1ZSkgKyBpdGVtVG9wID4gdndIZWlnaHQpID8gMCA6ICdhdXRvJ1xyXG4gICAgICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgc3ViTmF2Lm9uKCdtb3VzZWxlYXZlJywgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHRvZ2dsZVRvdWNoSXRlbSgkbGlzdEl0ZW0pO1xyXG4gICAgICAgICAgICBzdWJOYXYucmVtb3ZlKCk7XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIHJldHVybiBzdWJOYXY7XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gcmVtb3ZlRmxvYXRpbmdOYXYoKSB7XHJcbiAgICAgICAgJCgnLnNpZGViYXItc3VibmF2Lm5hdi1mbG9hdGluZycpLnJlbW92ZSgpO1xyXG4gICAgICAgICQoJy5zaWRlYWJyLWJhY2tkcm9wJykucmVtb3ZlKCk7XHJcbiAgICAgICAgJCgnLnNpZGViYXIgbGkub3BlbicpLnJlbW92ZUNsYXNzKCdvcGVuJyk7XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gaXNUb3VjaCgpIHtcclxuICAgICAgICByZXR1cm4gJGh0bWwuaGFzQ2xhc3MoJ3RvdWNoJyk7XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gaXNTaWRlYmFyQ29sbGFwc2VkKCkge1xyXG4gICAgICAgIHJldHVybiAkYm9keS5oYXNDbGFzcygnYXNpZGUtY29sbGFwc2VkJykgfHwgJGJvZHkuaGFzQ2xhc3MoJ2FzaWRlLWNvbGxhcHNlZC10ZXh0Jyk7XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gaXNTaWRlYmFyVG9nZ2xlZCgpIHtcclxuICAgICAgICByZXR1cm4gJGJvZHkuaGFzQ2xhc3MoJ2FzaWRlLXRvZ2dsZWQnKTtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBpc01vYmlsZSgpIHtcclxuICAgICAgICByZXR1cm4gZG9jdW1lbnQuYm9keS5jbGllbnRXaWR0aCA8IEFQUF9NRURJQVFVRVJZLnRhYmxldDtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBpc0ZpeGVkKCkge1xyXG4gICAgICAgIHJldHVybiAkYm9keS5oYXNDbGFzcygnbGF5b3V0LWZpeGVkJyk7XHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gdXNlQXNpZGVIb3ZlcigpIHtcclxuICAgICAgICByZXR1cm4gJGJvZHkuaGFzQ2xhc3MoJ2FzaWRlLWhvdmVyJyk7XHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFNMSU1TQ1JPTExcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRTbGltc1Nyb2xsKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0U2xpbXNTcm9sbCgpIHtcclxuXHJcbiAgICAgICAgaWYgKCEkLmZuIHx8ICEkLmZuLnNsaW1TY3JvbGwpIHJldHVybjtcclxuXHJcbiAgICAgICAgJCgnW2RhdGEtc2Nyb2xsYWJsZV0nKS5lYWNoKGZ1bmN0aW9uKCkge1xyXG5cclxuICAgICAgICAgICAgdmFyIGVsZW1lbnQgPSAkKHRoaXMpLFxyXG4gICAgICAgICAgICAgICAgZGVmYXVsdEhlaWdodCA9IDI1MDtcclxuXHJcbiAgICAgICAgICAgIGVsZW1lbnQuc2xpbVNjcm9sbCh7XHJcbiAgICAgICAgICAgICAgICBoZWlnaHQ6IChlbGVtZW50LmRhdGEoJ2hlaWdodCcpIHx8IGRlZmF1bHRIZWlnaHQpXHJcbiAgICAgICAgICAgIH0pO1xyXG5cclxuICAgICAgICB9KTtcclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gVGFibGUgQ2hlY2sgQWxsXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0VGFibGVDaGVja0FsbCk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdFRhYmxlQ2hlY2tBbGwoKSB7XHJcblxyXG4gICAgICAgICQoJ1tkYXRhLWNoZWNrLWFsbF0nKS5vbignY2hhbmdlJywgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHZhciAkdGhpcyA9ICQodGhpcyksXHJcbiAgICAgICAgICAgICAgICBpbmRleCA9ICR0aGlzLmluZGV4KCkgKyAxLFxyXG4gICAgICAgICAgICAgICAgY2hlY2tib3ggPSAkdGhpcy5maW5kKCdpbnB1dFt0eXBlPVwiY2hlY2tib3hcIl0nKSxcclxuICAgICAgICAgICAgICAgIHRhYmxlID0gJHRoaXMucGFyZW50cygndGFibGUnKTtcclxuICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRvIGFmZmVjdCBvbmx5IHRoZSBjb3JyZWN0IGNoZWNrYm94IGNvbHVtblxyXG4gICAgICAgICAgICB0YWJsZS5maW5kKCd0Ym9keSA+IHRyID4gdGQ6bnRoLWNoaWxkKCcgKyBpbmRleCArICcpIGlucHV0W3R5cGU9XCJjaGVja2JveFwiXScpXHJcbiAgICAgICAgICAgICAgICAucHJvcCgnY2hlY2tlZCcsIGNoZWNrYm94WzBdLmNoZWNrZWQpO1xyXG5cclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFRPR0dMRSBTVEFURVxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFRvZ2dsZVN0YXRlKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0VG9nZ2xlU3RhdGUoKSB7XHJcblxyXG4gICAgICAgIHZhciAkYm9keSA9ICQoJ2JvZHknKTtcclxuICAgICAgICB2YXIgdG9nZ2xlID0gbmV3IFN0YXRlVG9nZ2xlcigpO1xyXG5cclxuICAgICAgICAkKCdbZGF0YS10b2dnbGUtc3RhdGVdJylcclxuICAgICAgICAgICAgLm9uKCdjbGljaycsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgICAgIC8vIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XHJcbiAgICAgICAgICAgICAgICB2YXIgZWxlbWVudCA9ICQodGhpcyksXHJcbiAgICAgICAgICAgICAgICAgICAgY2xhc3NuYW1lID0gZWxlbWVudC5kYXRhKCd0b2dnbGVTdGF0ZScpLFxyXG4gICAgICAgICAgICAgICAgICAgIHRhcmdldCA9IGVsZW1lbnQuZGF0YSgndGFyZ2V0JyksXHJcbiAgICAgICAgICAgICAgICAgICAgbm9QZXJzaXN0ID0gKGVsZW1lbnQuYXR0cignZGF0YS1uby1wZXJzaXN0JykgIT09IHVuZGVmaW5lZCk7XHJcblxyXG4gICAgICAgICAgICAgICAgLy8gU3BlY2lmeSBhIHRhcmdldCBzZWxlY3RvciB0byB0b2dnbGUgY2xhc3NuYW1lXHJcbiAgICAgICAgICAgICAgICAvLyB1c2UgYm9keSBieSBkZWZhdWx0XHJcbiAgICAgICAgICAgICAgICB2YXIgJHRhcmdldCA9IHRhcmdldCA/ICQodGFyZ2V0KSA6ICRib2R5O1xyXG5cclxuICAgICAgICAgICAgICAgIGlmIChjbGFzc25hbWUpIHtcclxuICAgICAgICAgICAgICAgICAgICBpZiAoJHRhcmdldC5oYXNDbGFzcyhjbGFzc25hbWUpKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICR0YXJnZXQucmVtb3ZlQ2xhc3MoY2xhc3NuYW1lKTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKCFub1BlcnNpc3QpXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB0b2dnbGUucmVtb3ZlU3RhdGUoY2xhc3NuYW1lKTtcclxuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAkdGFyZ2V0LmFkZENsYXNzKGNsYXNzbmFtZSk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmICghbm9QZXJzaXN0KVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgdG9nZ2xlLmFkZFN0YXRlKGNsYXNzbmFtZSk7XHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgICAgICAvLyBzb21lIGVsZW1lbnRzIG1heSBuZWVkIHRoaXMgd2hlbiB0b2dnbGVkIGNsYXNzIGNoYW5nZSB0aGUgY29udGVudCBzaXplXHJcbiAgICAgICAgICAgICAgICBpZiAodHlwZW9mKEV2ZW50KSA9PT0gJ2Z1bmN0aW9uJykgeyAvLyBtb2Rlcm4gYnJvd3NlcnNcclxuICAgICAgICAgICAgICAgICAgICB3aW5kb3cuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ3Jlc2l6ZScpKTtcclxuICAgICAgICAgICAgICAgIH0gZWxzZSB7IC8vIG9sZCBicm93c2VycyBhbmQgSUVcclxuICAgICAgICAgICAgICAgICAgICB2YXIgcmVzaXplRXZlbnQgPSB3aW5kb3cuZG9jdW1lbnQuY3JlYXRlRXZlbnQoJ1VJRXZlbnRzJyk7XHJcbiAgICAgICAgICAgICAgICAgICAgcmVzaXplRXZlbnQuaW5pdFVJRXZlbnQoJ3Jlc2l6ZScsIHRydWUsIGZhbHNlLCB3aW5kb3csIDApO1xyXG4gICAgICAgICAgICAgICAgICAgIHdpbmRvdy5kaXNwYXRjaEV2ZW50KHJlc2l6ZUV2ZW50KTtcclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfSk7XHJcblxyXG4gICAgfVxyXG5cclxuICAgIC8vIEhhbmRsZSBzdGF0ZXMgdG8vZnJvbSBsb2NhbHN0b3JhZ2VcclxuICAgIHZhciBTdGF0ZVRvZ2dsZXIgPSBmdW5jdGlvbigpIHtcclxuXHJcbiAgICAgICAgdmFyIFNUT1JBR0VfS0VZX05BTUUgPSAnanEtdG9nZ2xlU3RhdGUnO1xyXG5cclxuICAgICAgICAvKiogQWRkIGEgc3RhdGUgdG8gdGhlIGJyb3dzZXIgc3RvcmFnZSB0byBiZSByZXN0b3JlZCBsYXRlciAqL1xyXG4gICAgICAgIHRoaXMuYWRkU3RhdGUgPSBmdW5jdGlvbihjbGFzc25hbWUpIHtcclxuICAgICAgICAgICAgdmFyIGRhdGEgPSBTdG9yYWdlcy5sb2NhbFN0b3JhZ2UuZ2V0KFNUT1JBR0VfS0VZX05BTUUpO1xyXG4gICAgICAgICAgICBpZiAoZGF0YSBpbnN0YW5jZW9mIEFycmF5KSBkYXRhLnB1c2goY2xhc3NuYW1lKTtcclxuICAgICAgICAgICAgZWxzZSBkYXRhID0gW2NsYXNzbmFtZV07XHJcbiAgICAgICAgICAgIFN0b3JhZ2VzLmxvY2FsU3RvcmFnZS5zZXQoU1RPUkFHRV9LRVlfTkFNRSwgZGF0YSk7XHJcbiAgICAgICAgfTtcclxuICAgICAgICAvKiogUmVtb3ZlIGEgc3RhdGUgZnJvbSB0aGUgYnJvd3NlciBzdG9yYWdlICovXHJcbiAgICAgICAgdGhpcy5yZW1vdmVTdGF0ZSA9IGZ1bmN0aW9uKGNsYXNzbmFtZSkge1xyXG4gICAgICAgICAgICB2YXIgZGF0YSA9IFN0b3JhZ2VzLmxvY2FsU3RvcmFnZS5nZXQoU1RPUkFHRV9LRVlfTkFNRSk7XHJcbiAgICAgICAgICAgIGlmIChkYXRhKSB7XHJcbiAgICAgICAgICAgICAgICB2YXIgaW5kZXggPSBkYXRhLmluZGV4T2YoY2xhc3NuYW1lKTtcclxuICAgICAgICAgICAgICAgIGlmIChpbmRleCAhPT0gLTEpIGRhdGEuc3BsaWNlKGluZGV4LCAxKTtcclxuICAgICAgICAgICAgICAgIFN0b3JhZ2VzLmxvY2FsU3RvcmFnZS5zZXQoU1RPUkFHRV9LRVlfTkFNRSwgZGF0YSk7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9O1xyXG4gICAgICAgIC8qKiBMb2FkIHRoZSBzdGF0ZSBzdHJpbmcgYW5kIHJlc3RvcmUgdGhlIGNsYXNzbGlzdCAqL1xyXG4gICAgICAgIHRoaXMucmVzdG9yZVN0YXRlID0gZnVuY3Rpb24oJGVsZW0pIHtcclxuICAgICAgICAgICAgdmFyIGRhdGEgPSBTdG9yYWdlcy5sb2NhbFN0b3JhZ2UuZ2V0KFNUT1JBR0VfS0VZX05BTUUpO1xyXG4gICAgICAgICAgICBpZiAoZGF0YSBpbnN0YW5jZW9mIEFycmF5KVxyXG4gICAgICAgICAgICAgICAgJGVsZW0uYWRkQ2xhc3MoZGF0YS5qb2luKCcgJykpO1xyXG4gICAgICAgIH07XHJcbiAgICB9O1xyXG5cclxuICAgIHdpbmRvdy5TdGF0ZVRvZ2dsZXIgPSBTdGF0ZVRvZ2dsZXI7XHJcblxyXG59KSgpOyIsIi8qKj09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxyXG4gKiBNb2R1bGU6IHRyaWdnZXItcmVzaXplLmpzXHJcbiAqIFRyaWdnZXJzIGEgd2luZG93IHJlc2l6ZSBldmVudCBmcm9tIGFueSBlbGVtZW50XHJcbiA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0qL1xyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFRyaWdnZXJSZXNpemUpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRUcmlnZ2VyUmVzaXplKCkge1xyXG4gICAgICAgIHZhciBlbGVtZW50ID0gJCgnW2RhdGEtdHJpZ2dlci1yZXNpemVdJyk7XHJcbiAgICAgICAgdmFyIHZhbHVlID0gZWxlbWVudC5kYXRhKCd0cmlnZ2VyUmVzaXplJylcclxuICAgICAgICBlbGVtZW50Lm9uKCdjbGljaycsIGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICBzZXRUaW1lb3V0KGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgLy8gYWxsIElFIGZyaWVuZGx5IGRpc3BhdGNoRXZlbnRcclxuICAgICAgICAgICAgICAgIHZhciBldnQgPSBkb2N1bWVudC5jcmVhdGVFdmVudCgnVUlFdmVudHMnKTtcclxuICAgICAgICAgICAgICAgIGV2dC5pbml0VUlFdmVudCgncmVzaXplJywgdHJ1ZSwgZmFsc2UsIHdpbmRvdywgMCk7XHJcbiAgICAgICAgICAgICAgICB3aW5kb3cuZGlzcGF0Y2hFdmVudChldnQpO1xyXG4gICAgICAgICAgICAgICAgLy8gbW9kZXJuIGRpc3BhdGNoRXZlbnQgd2F5XHJcbiAgICAgICAgICAgICAgICAvLyB3aW5kb3cuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ3Jlc2l6ZScpKTtcclxuICAgICAgICAgICAgfSwgdmFsdWUgfHwgMzAwKTtcclxuICAgICAgICB9KTtcclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gQ3VzdG9tIENvZGVcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRDdXN0b20pO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRDdXN0b20oKSB7XHJcblxyXG4gICAgICAgIC8vIGN1c3RvbSBjb2RlXHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiXX0=
