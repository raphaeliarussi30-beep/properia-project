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
})(); // Knob chart
// -----------------------------------


(function () {
  'use strict';

  $(initKnob);

  function initKnob() {
    if (!$.fn.knob) return;
    var knobLoaderOptions1 = {
      width: '50%',
      // responsive
      displayInput: true,
      fgColor: APP_COLORS['info']
    };
    $('#knob-chart1').knob(knobLoaderOptions1);
    var knobLoaderOptions2 = {
      width: '50%',
      // responsive
      displayInput: true,
      fgColor: APP_COLORS['purple'],
      readOnly: true
    };
    $('#knob-chart2').knob(knobLoaderOptions2);
    var knobLoaderOptions3 = {
      width: '50%',
      // responsive
      displayInput: true,
      fgColor: APP_COLORS['info'],
      bgColor: APP_COLORS['gray'],
      angleOffset: -125,
      angleArc: 250
    };
    $('#knob-chart3').knob(knobLoaderOptions3);
    var knobLoaderOptions4 = {
      width: '50%',
      // responsive
      displayInput: true,
      fgColor: APP_COLORS['pink'],
      displayPrevious: true,
      thickness: 0.1,
      lineCap: 'round'
    };
    $('#knob-chart4').knob(knobLoaderOptions4);
  }
})(); // Chart JS
// -----------------------------------


(function () {
  'use strict';

  $(initChartJS);

  function initChartJS() {
    if (typeof Chart === 'undefined') return; // random values for demo

    var rFactor = function rFactor() {
      return Math.round(Math.random() * 100);
    }; // Line chart
    // -----------------------------------


    var lineData = {
      labels: ['January', 'February', 'March', 'April', 'May', 'June', 'July'],
      datasets: [{
        label: 'My First dataset',
        backgroundColor: 'rgba(114,102,186,0.2)',
        borderColor: 'rgba(114,102,186,1)',
        pointBorderColor: '#fff',
        data: [rFactor(), rFactor(), rFactor(), rFactor(), rFactor(), rFactor(), rFactor()]
      }, {
        label: 'My Second dataset',
        backgroundColor: 'rgba(35,183,229,0.2)',
        borderColor: 'rgba(35,183,229,1)',
        pointBorderColor: '#fff',
        data: [rFactor(), rFactor(), rFactor(), rFactor(), rFactor(), rFactor(), rFactor()]
      }]
    };
    var lineOptions = {
      legend: {
        display: false
      }
    };
    var linectx = document.getElementById('chartjs-linechart').getContext('2d');
    var lineChart = new Chart(linectx, {
      data: lineData,
      type: 'line',
      options: lineOptions
    }); // Bar chart
    // -----------------------------------

    var barData = {
      labels: ['January', 'February', 'March', 'April', 'May', 'June', 'July'],
      datasets: [{
        backgroundColor: '#23b7e5',
        borderColor: '#23b7e5',
        data: [rFactor(), rFactor(), rFactor(), rFactor(), rFactor(), rFactor(), rFactor()]
      }, {
        backgroundColor: '#5d9cec',
        borderColor: '#5d9cec',
        data: [rFactor(), rFactor(), rFactor(), rFactor(), rFactor(), rFactor(), rFactor()]
      }]
    };
    var barOptions = {
      legend: {
        display: false
      }
    };
    var barctx = document.getElementById('chartjs-barchart').getContext('2d');
    var barChart = new Chart(barctx, {
      data: barData,
      type: 'bar',
      options: barOptions
    }); //  Doughnut chart
    // -----------------------------------

    var doughnutData = {
      labels: ['Purple', 'Yellow', 'Blue'],
      datasets: [{
        data: [300, 50, 100],
        backgroundColor: ['#7266ba', '#fad732', '#23b7e5'],
        hoverBackgroundColor: ['#7266ba', '#fad732', '#23b7e5']
      }]
    };
    var doughnutOptions = {
      legend: {
        display: false
      }
    };
    var doughnutctx = document.getElementById('chartjs-doughnutchart').getContext('2d');
    var doughnutChart = new Chart(doughnutctx, {
      data: doughnutData,
      type: 'doughnut',
      options: doughnutOptions
    }); // Pie chart
    // -----------------------------------

    var pieData = {
      labels: ['Purple', 'Yellow', 'Blue'],
      datasets: [{
        data: [300, 50, 100],
        backgroundColor: ['#7266ba', '#fad732', '#23b7e5'],
        hoverBackgroundColor: ['#7266ba', '#fad732', '#23b7e5']
      }]
    };
    var pieOptions = {
      legend: {
        display: false
      }
    };
    var piectx = document.getElementById('chartjs-piechart').getContext('2d');
    var pieChart = new Chart(piectx, {
      data: pieData,
      type: 'pie',
      options: pieOptions
    }); // Polar chart
    // -----------------------------------

    var polarData = {
      datasets: [{
        data: [11, 16, 7, 3],
        backgroundColor: ['#f532e5', '#7266ba', '#f532e5', '#7266ba'],
        label: 'My dataset' // for legend

      }],
      labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4']
    };
    var polarOptions = {
      legend: {
        display: false
      }
    };
    var polarctx = document.getElementById('chartjs-polarchart').getContext('2d');
    var polarChart = new Chart(polarctx, {
      data: polarData,
      type: 'polarArea',
      options: polarOptions
    }); // Radar chart
    // -----------------------------------

    var radarData = {
      labels: ['Eating', 'Drinking', 'Sleeping', 'Designing', 'Coding', 'Cycling', 'Running'],
      datasets: [{
        label: 'My First dataset',
        backgroundColor: 'rgba(114,102,186,0.2)',
        borderColor: 'rgba(114,102,186,1)',
        data: [65, 59, 90, 81, 56, 55, 40]
      }, {
        label: 'My Second dataset',
        backgroundColor: 'rgba(151,187,205,0.2)',
        borderColor: 'rgba(151,187,205,1)',
        data: [28, 48, 40, 19, 96, 27, 100]
      }]
    };
    var radarOptions = {
      legend: {
        display: false
      }
    };
    var radarctx = document.getElementById('chartjs-radarchart').getContext('2d');
    var radarChart = new Chart(radarctx, {
      data: radarData,
      type: 'radar',
      options: radarOptions
    });
  }
})(); // Chartist
// -----------------------------------


(function () {
  'use strict';

  $(initChartists);

  function initChartists() {
    if (typeof Chartist === 'undefined') return; // Bar bipolar
    // -----------------------------------

    var data1 = {
      labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10'],
      series: [[1, 2, 4, 8, 6, -2, -1, -4, -6, -2]]
    };
    var options1 = {
      high: 10,
      low: -10,
      height: 280,
      axisX: {
        labelInterpolationFnc: function labelInterpolationFnc(value, index) {
          return index % 2 === 0 ? value : null;
        }
      }
    };
    new Chartist.Bar('#ct-bar1', data1, options1); // Bar Horizontal
    // -----------------------------------

    new Chartist.Bar('#ct-bar2', {
      labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      series: [[5, 4, 3, 7, 5, 10, 3], [3, 2, 9, 5, 4, 6, 4]]
    }, {
      seriesBarDistance: 10,
      reverseData: true,
      horizontalBars: true,
      height: 280,
      axisY: {
        offset: 70
      }
    }); // Line
    // -----------------------------------

    new Chartist.Line('#ct-line1', {
      labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      series: [[12, 9, 7, 8, 5], [2, 1, 3.5, 7, 3], [1, 3, 4, 5, 6]]
    }, {
      fullWidth: true,
      height: 280,
      chartPadding: {
        right: 40
      }
    }); // SVG Animation
    // -----------------------------------

    var chart1 = new Chartist.Line('#ct-line3', {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      series: [[1, 5, 2, 5, 4, 3], [2, 3, 4, 8, 1, 2], [5, 4, 3, 2, 1, 0.5]]
    }, {
      low: 0,
      showArea: true,
      showPoint: false,
      fullWidth: true,
      height: 300
    });
    chart1.on('draw', function (data) {
      if (data.type === 'line' || data.type === 'area') {
        data.element.animate({
          d: {
            begin: 2000 * data.index,
            dur: 2000,
            from: data.path.clone().scale(1, 0).translate(0, data.chartRect.height()).stringify(),
            to: data.path.clone().stringify(),
            easing: Chartist.Svg.Easing.easeOutQuint
          }
        });
      }
    }); // Slim animation
    // -----------------------------------

    var chart = new Chartist.Line('#ct-line2', {
      labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
      series: [[12, 9, 7, 8, 5, 4, 6, 2, 3, 3, 4, 6], [4, 5, 3, 7, 3, 5, 5, 3, 4, 4, 5, 5], [5, 3, 4, 5, 6, 3, 3, 4, 5, 6, 3, 4], [3, 4, 5, 6, 7, 6, 4, 5, 6, 7, 6, 3]]
    }, {
      low: 0,
      height: 300
    }); // Let's put a sequence number aside so we can use it in the event callbacks

    var seq = 0,
        delays = 80,
        durations = 500; // Once the chart is fully created we reset the sequence

    chart.on('created', function () {
      seq = 0;
    }); // On each drawn element by Chartist we use the Chartist.Svg API to trigger SMIL animations

    chart.on('draw', function (data) {
      seq++;

      if (data.type === 'line') {
        // If the drawn element is a line we do a simple opacity fade in. This could also be achieved using CSS3 animations.
        data.element.animate({
          opacity: {
            // The delay when we like to start the animation
            begin: seq * delays + 1000,
            // Duration of the animation
            dur: durations,
            // The value where the animation should start
            from: 0,
            // The value where it should end
            to: 1
          }
        });
      } else if (data.type === 'label' && data.axis === 'x') {
        data.element.animate({
          y: {
            begin: seq * delays,
            dur: durations,
            from: data.y + 100,
            to: data.y,
            // We can specify an easing function from Chartist.Svg.Easing
            easing: 'easeOutQuart'
          }
        });
      } else if (data.type === 'label' && data.axis === 'y') {
        data.element.animate({
          x: {
            begin: seq * delays,
            dur: durations,
            from: data.x - 100,
            to: data.x,
            easing: 'easeOutQuart'
          }
        });
      } else if (data.type === 'point') {
        data.element.animate({
          x1: {
            begin: seq * delays,
            dur: durations,
            from: data.x - 10,
            to: data.x,
            easing: 'easeOutQuart'
          },
          x2: {
            begin: seq * delays,
            dur: durations,
            from: data.x - 10,
            to: data.x,
            easing: 'easeOutQuart'
          },
          opacity: {
            begin: seq * delays,
            dur: durations,
            from: 0,
            to: 1,
            easing: 'easeOutQuart'
          }
        });
      } else if (data.type === 'grid') {
        // Using data.axis we get x or y which we can use to construct our animation definition objects
        var pos1Animation = {
          begin: seq * delays,
          dur: durations,
          from: data[data.axis.units.pos + '1'] - 30,
          to: data[data.axis.units.pos + '1'],
          easing: 'easeOutQuart'
        };
        var pos2Animation = {
          begin: seq * delays,
          dur: durations,
          from: data[data.axis.units.pos + '2'] - 100,
          to: data[data.axis.units.pos + '2'],
          easing: 'easeOutQuart'
        };
        var animations = {};
        animations[data.axis.units.pos + '1'] = pos1Animation;
        animations[data.axis.units.pos + '2'] = pos2Animation;
        animations['opacity'] = {
          begin: seq * delays,
          dur: durations,
          from: 0,
          to: 1,
          easing: 'easeOutQuart'
        };
        data.element.animate(animations);
      }
    }); // For the sake of the example we update the chart every time it's created with a delay of 10 seconds

    chart.on('created', function () {
      if (window.__exampleAnimateTimeout) {
        clearTimeout(window.__exampleAnimateTimeout);
        window.__exampleAnimateTimeout = null;
      }

      window.__exampleAnimateTimeout = setTimeout(chart.update.bind(chart), 12000);
    });
  }
})(); // Easypie chart Loader
// -----------------------------------


(function () {
  'use strict';

  $(initEasyPieChart);

  function initEasyPieChart() {
    if (!$.fn.easyPieChart) return; // Usage via data attributes
    // <div class="easypie-chart" data-easypiechart data-percent="X" data-optionName="value"></div>

    $('[data-easypiechart]').each(function () {
      var $elem = $(this);
      var options = $elem.data();
      $elem.easyPieChart(options || {});
    }); // programmatic usage

    var pieOptions1 = {
      animate: {
        duration: 800,
        enabled: true
      },
      barColor: APP_COLORS['success'],
      trackColor: false,
      scaleColor: false,
      lineWidth: 10,
      lineCap: 'circle'
    };
    $('#easypie1').easyPieChart(pieOptions1);
    var pieOptions2 = {
      animate: {
        duration: 800,
        enabled: true
      },
      barColor: APP_COLORS['warning'],
      trackColor: false,
      scaleColor: false,
      lineWidth: 4,
      lineCap: 'circle'
    };
    $('#easypie2').easyPieChart(pieOptions2);
    var pieOptions3 = {
      animate: {
        duration: 800,
        enabled: true
      },
      barColor: APP_COLORS['danger'],
      trackColor: false,
      scaleColor: APP_COLORS['gray'],
      lineWidth: 15,
      lineCap: 'circle'
    };
    $('#easypie3').easyPieChart(pieOptions3);
    var pieOptions4 = {
      animate: {
        duration: 800,
        enabled: true
      },
      barColor: APP_COLORS['danger'],
      trackColor: APP_COLORS['yellow'],
      scaleColor: APP_COLORS['gray-dark'],
      lineWidth: 15,
      lineCap: 'circle'
    };
    $('#easypie4').easyPieChart(pieOptions4);
  }
})(); // CHART SPLINE
// -----------------------------------


(function () {
  'use strict';

  $(initFlotSpline);

  function initFlotSpline() {
    var data = [{
      "label": "Uniques",
      "color": "#768294",
      "data": [["Mar", 70], ["Apr", 85], ["May", 59], ["Jun", 93], ["Jul", 66], ["Aug", 86], ["Sep", 60]]
    }, {
      "label": "Recurrent",
      "color": "#1f92fe",
      "data": [["Mar", 21], ["Apr", 12], ["May", 27], ["Jun", 24], ["Jul", 16], ["Aug", 39], ["Sep", 15]]
    }];
    var datav2 = [{
      "label": "Hours",
      "color": "#23b7e5",
      "data": [["Jan", 70], ["Feb", 20], ["Mar", 70], ["Apr", 85], ["May", 59], ["Jun", 93], ["Jul", 66], ["Aug", 86], ["Sep", 60], ["Oct", 60], ["Nov", 12], ["Dec", 50]]
    }, {
      "label": "Commits",
      "color": "#7266ba",
      "data": [["Jan", 20], ["Feb", 70], ["Mar", 30], ["Apr", 50], ["May", 85], ["Jun", 43], ["Jul", 96], ["Aug", 36], ["Sep", 80], ["Oct", 10], ["Nov", 72], ["Dec", 31]]
    }];
    var datav3 = [{
      "label": "Home",
      "color": "#1ba3cd",
      "data": [["1", 38], ["2", 40], ["3", 42], ["4", 48], ["5", 50], ["6", 70], ["7", 145], ["8", 70], ["9", 59], ["10", 48], ["11", 38], ["12", 29], ["13", 30], ["14", 22], ["15", 28]]
    }, {
      "label": "Overall",
      "color": "#3a3f51",
      "data": [["1", 16], ["2", 18], ["3", 17], ["4", 16], ["5", 30], ["6", 110], ["7", 19], ["8", 18], ["9", 110], ["10", 19], ["11", 16], ["12", 10], ["13", 20], ["14", 10], ["15", 20]]
    }];
    var options = {
      series: {
        lines: {
          show: false
        },
        points: {
          show: true,
          radius: 4
        },
        splines: {
          show: true,
          tension: 0.4,
          lineWidth: 1,
          fill: 0.5
        }
      },
      grid: {
        borderColor: '#eee',
        borderWidth: 1,
        hoverable: true,
        backgroundColor: '#fcfcfc'
      },
      tooltip: true,
      tooltipOpts: {
        content: function content(label, x, y) {
          return x + ' : ' + y;
        }
      },
      xaxis: {
        tickColor: '#fcfcfc',
        mode: 'categories'
      },
      yaxis: {
        min: 0,
        max: 150,
        // optional: use it for a clear represetation
        tickColor: '#eee',
        //position: 'right' or 'left',
        tickFormatter: function tickFormatter(v) {
          return v
          /* + ' visitors'*/
          ;
        }
      },
      shadowSize: 0
    };
    var chart = $('.chart-spline');
    if (chart.length) $.plot(chart, data, options);
    var chartv2 = $('.chart-splinev2');
    if (chartv2.length) $.plot(chartv2, datav2, options);
    var chartv3 = $('.chart-splinev3');
    if (chartv3.length) $.plot(chartv3, datav3, options);
  }
})(); // CHART AREA
// -----------------------------------


(function () {
  'use strict';

  $(initFlotArea);

  function initFlotArea() {
    var data = [{
      "label": "Uniques",
      "color": "#aad874",
      "data": [["Mar", 50], ["Apr", 84], ["May", 52], ["Jun", 88], ["Jul", 69], ["Aug", 92], ["Sep", 58]]
    }, {
      "label": "Recurrent",
      "color": "#7dc7df",
      "data": [["Mar", 13], ["Apr", 44], ["May", 44], ["Jun", 27], ["Jul", 38], ["Aug", 11], ["Sep", 39]]
    }];
    var options = {
      series: {
        lines: {
          show: true,
          fill: 0.8
        },
        points: {
          show: true,
          radius: 4
        }
      },
      grid: {
        borderColor: '#eee',
        borderWidth: 1,
        hoverable: true,
        backgroundColor: '#fcfcfc'
      },
      tooltip: true,
      tooltipOpts: {
        content: function content(label, x, y) {
          return x + ' : ' + y;
        }
      },
      xaxis: {
        tickColor: '#fcfcfc',
        mode: 'categories'
      },
      yaxis: {
        min: 0,
        tickColor: '#eee',
        // position: 'right' or 'left'
        tickFormatter: function tickFormatter(v) {
          return v + ' visitors';
        }
      },
      shadowSize: 0
    };
    var chart = $('.chart-area');
    if (chart.length) $.plot(chart, data, options);
  }
})(); // CHART BAR
// -----------------------------------


(function () {
  'use strict';

  $(initFlotBar);

  function initFlotBar() {
    var data = [{
      "label": "Sales",
      "color": "#9cd159",
      "data": [["Jan", 27], ["Feb", 82], ["Mar", 56], ["Apr", 14], ["May", 28], ["Jun", 77], ["Jul", 23], ["Aug", 49], ["Sep", 81], ["Oct", 20]]
    }];
    var options = {
      series: {
        bars: {
          align: 'center',
          lineWidth: 0,
          show: true,
          barWidth: 0.6,
          fill: 0.9
        }
      },
      grid: {
        borderColor: '#eee',
        borderWidth: 1,
        hoverable: true,
        backgroundColor: '#fcfcfc'
      },
      tooltip: true,
      tooltipOpts: {
        content: function content(label, x, y) {
          return x + ' : ' + y;
        }
      },
      xaxis: {
        tickColor: '#fcfcfc',
        mode: 'categories'
      },
      yaxis: {
        // position: 'right' or 'left'
        tickColor: '#eee'
      },
      shadowSize: 0
    };
    var chart = $('.chart-bar');
    if (chart.length) $.plot(chart, data, options);
  }
})(); // CHART BAR STACKED
// -----------------------------------


(function () {
  'use strict';

  $(initFlotBarStacked);

  function initFlotBarStacked() {
    var data = [{
      "label": "Tweets",
      "color": "#51bff2",
      "data": [["Jan", 56], ["Feb", 81], ["Mar", 97], ["Apr", 44], ["May", 24], ["Jun", 85], ["Jul", 94], ["Aug", 78], ["Sep", 52], ["Oct", 17], ["Nov", 90], ["Dec", 62]]
    }, {
      "label": "Likes",
      "color": "#4a8ef1",
      "data": [["Jan", 69], ["Feb", 135], ["Mar", 14], ["Apr", 100], ["May", 100], ["Jun", 62], ["Jul", 115], ["Aug", 22], ["Sep", 104], ["Oct", 132], ["Nov", 72], ["Dec", 61]]
    }, {
      "label": "+1",
      "color": "#f0693a",
      "data": [["Jan", 29], ["Feb", 36], ["Mar", 47], ["Apr", 21], ["May", 5], ["Jun", 49], ["Jul", 37], ["Aug", 44], ["Sep", 28], ["Oct", 9], ["Nov", 12], ["Dec", 35]]
    }];
    var datav2 = [{
      "label": "Pending",
      "color": "#9289ca",
      "data": [["Pj1", 86], ["Pj2", 136], ["Pj3", 97], ["Pj4", 110], ["Pj5", 62], ["Pj6", 85], ["Pj7", 115], ["Pj8", 78], ["Pj9", 104], ["Pj10", 82], ["Pj11", 97], ["Pj12", 110], ["Pj13", 62]]
    }, {
      "label": "Assigned",
      "color": "#7266ba",
      "data": [["Pj1", 49], ["Pj2", 81], ["Pj3", 47], ["Pj4", 44], ["Pj5", 100], ["Pj6", 49], ["Pj7", 94], ["Pj8", 44], ["Pj9", 52], ["Pj10", 17], ["Pj11", 47], ["Pj12", 44], ["Pj13", 100]]
    }, {
      "label": "Completed",
      "color": "#564aa3",
      "data": [["Pj1", 29], ["Pj2", 56], ["Pj3", 14], ["Pj4", 21], ["Pj5", 5], ["Pj6", 24], ["Pj7", 37], ["Pj8", 22], ["Pj9", 28], ["Pj10", 9], ["Pj11", 14], ["Pj12", 21], ["Pj13", 5]]
    }];
    var options = {
      series: {
        stack: true,
        bars: {
          align: 'center',
          lineWidth: 0,
          show: true,
          barWidth: 0.6,
          fill: 0.9
        }
      },
      grid: {
        borderColor: '#eee',
        borderWidth: 1,
        hoverable: true,
        backgroundColor: '#fcfcfc'
      },
      tooltip: true,
      tooltipOpts: {
        content: function content(label, x, y) {
          return x + ' : ' + y;
        }
      },
      xaxis: {
        tickColor: '#fcfcfc',
        mode: 'categories'
      },
      yaxis: {
        // position: 'right' or 'left'
        tickColor: '#eee'
      },
      shadowSize: 0
    };
    var chart = $('.chart-bar-stacked');
    if (chart.length) $.plot(chart, data, options);
    var chartv2 = $('.chart-bar-stackedv2');
    if (chartv2.length) $.plot(chartv2, datav2, options);
  }
})(); // CHART DONUT
// -----------------------------------


(function () {
  'use strict';

  $(initFlotDonut);

  function initFlotDonut() {
    var data = [{
      "color": "#39C558",
      "data": 60,
      "label": "Coffee"
    }, {
      "color": "#00b4ff",
      "data": 90,
      "label": "CSS"
    }, {
      "color": "#FFBE41",
      "data": 50,
      "label": "LESS"
    }, {
      "color": "#ff3e43",
      "data": 80,
      "label": "Jade"
    }, {
      "color": "#937fc7",
      "data": 116,
      "label": "AngularJS"
    }];
    var options = {
      series: {
        pie: {
          show: true,
          innerRadius: 0.5 // This makes the donut shape

        }
      }
    };
    var chart = $('.chart-donut');
    if (chart.length) $.plot(chart, data, options);
  }
})(); // CHART LINE
// -----------------------------------


(function () {
  'use strict';

  $(initFlotLine);

  function initFlotLine() {
    var data = [{
      "label": "Complete",
      "color": "#5ab1ef",
      "data": [["Jan", 188], ["Feb", 183], ["Mar", 185], ["Apr", 199], ["May", 190], ["Jun", 194], ["Jul", 194], ["Aug", 184], ["Sep", 74]]
    }, {
      "label": "In Progress",
      "color": "#f5994e",
      "data": [["Jan", 153], ["Feb", 116], ["Mar", 136], ["Apr", 119], ["May", 148], ["Jun", 133], ["Jul", 118], ["Aug", 161], ["Sep", 59]]
    }, {
      "label": "Cancelled",
      "color": "#d87a80",
      "data": [["Jan", 111], ["Feb", 97], ["Mar", 93], ["Apr", 110], ["May", 102], ["Jun", 93], ["Jul", 92], ["Aug", 92], ["Sep", 44]]
    }];
    var options = {
      series: {
        lines: {
          show: true,
          fill: 0.01
        },
        points: {
          show: true,
          radius: 4
        }
      },
      grid: {
        borderColor: '#eee',
        borderWidth: 1,
        hoverable: true,
        backgroundColor: '#fcfcfc'
      },
      tooltip: true,
      tooltipOpts: {
        content: function content(label, x, y) {
          return x + ' : ' + y;
        }
      },
      xaxis: {
        tickColor: '#eee',
        mode: 'categories'
      },
      yaxis: {
        // position: 'right' or 'left'
        tickColor: '#eee'
      },
      shadowSize: 0
    };
    var chart = $('.chart-line');
    if (chart.length) $.plot(chart, data, options);
  }
})(); // CHART PIE
// -----------------------------------


(function () {
  'use strict';

  $(initFlotPie);

  function initFlotPie() {
    var data = [{
      "label": "jQuery",
      "color": "#4acab4",
      "data": 30
    }, {
      "label": "CSS",
      "color": "#ffea88",
      "data": 40
    }, {
      "label": "LESS",
      "color": "#ff8153",
      "data": 90
    }, {
      "label": "SASS",
      "color": "#878bb6",
      "data": 75
    }, {
      "label": "Jade",
      "color": "#b2d767",
      "data": 120
    }];
    var options = {
      series: {
        pie: {
          show: true,
          innerRadius: 0,
          label: {
            show: true,
            radius: 0.8,
            formatter: function formatter(label, series) {
              return '<div class="flot-pie-label">' + //label + ' : ' +
              Math.round(series.percent) + '%</div>';
            },
            background: {
              opacity: 0.8,
              color: '#222'
            }
          }
        }
      }
    };
    var chart = $('.chart-pie');
    if (chart.length) $.plot(chart, data, options);
  }
})(); // Morris
// -----------------------------------


(function () {
  'use strict';

  $(initMorris);

  function initMorris() {
    if (typeof Morris === 'undefined') return;
    var chartdata = [{
      y: "2006",
      a: 100,
      b: 90
    }, {
      y: "2007",
      a: 75,
      b: 65
    }, {
      y: "2008",
      a: 50,
      b: 40
    }, {
      y: "2009",
      a: 75,
      b: 65
    }, {
      y: "2010",
      a: 50,
      b: 40
    }, {
      y: "2011",
      a: 75,
      b: 65
    }, {
      y: "2012",
      a: 100,
      b: 90
    }];
    var donutdata = [{
      label: "Download Sales",
      value: 12
    }, {
      label: "In-Store Sales",
      value: 30
    }, {
      label: "Mail-Order Sales",
      value: 20
    }]; // Line Chart
    // -----------------------------------

    new Morris.Line({
      element: 'morris-line',
      data: chartdata,
      xkey: 'y',
      ykeys: ["a", "b"],
      labels: ["Serie A", "Serie B"],
      lineColors: ["#31C0BE", "#7a92a3"],
      resize: true
    }); // Donut Chart
    // -----------------------------------

    new Morris.Donut({
      element: 'morris-donut',
      data: donutdata,
      colors: ['#f05050', '#fad732', '#ff902b'],
      resize: true
    }); // Bar Chart
    // -----------------------------------

    new Morris.Bar({
      element: 'morris-bar',
      data: chartdata,
      xkey: 'y',
      ykeys: ["a", "b"],
      labels: ["Series A", "Series B"],
      xLabelMargin: 2,
      barColors: ['#23b7e5', '#f05050'],
      resize: true
    }); // Area Chart
    // -----------------------------------

    new Morris.Area({
      element: 'morris-area',
      data: chartdata,
      xkey: 'y',
      ykeys: ["a", "b"],
      labels: ["Serie A", "Serie B"],
      lineColors: ['#7266ba', '#23b7e5'],
      resize: true
    });
  }
})(); // Rickshaw
// -----------------------------------


(function () {
  'use strict';

  $(initMorris);

  function initMorris() {
    if (typeof Rickshaw === 'undefined') return;
    var seriesData = [[], [], []];
    var random = new Rickshaw.Fixtures.RandomData(150);

    for (var i = 0; i < 150; i++) {
      random.addData(seriesData);
    }

    var series1 = [{
      color: "#c05020",
      data: seriesData[0],
      name: 'New York'
    }, {
      color: "#30c020",
      data: seriesData[1],
      name: 'London'
    }, {
      color: "#6060c0",
      data: seriesData[2],
      name: 'Tokyo'
    }];
    var graph1 = new Rickshaw.Graph({
      element: document.querySelector("#rickshaw1"),
      series: series1,
      renderer: 'area'
    });
    graph1.render(); // Graph 2
    // -----------------------------------

    var graph2 = new Rickshaw.Graph({
      element: document.querySelector("#rickshaw2"),
      renderer: 'area',
      stroke: true,
      series: [{
        data: [{
          x: 0,
          y: 40
        }, {
          x: 1,
          y: 49
        }, {
          x: 2,
          y: 38
        }, {
          x: 3,
          y: 30
        }, {
          x: 4,
          y: 32
        }],
        color: '#f05050'
      }, {
        data: [{
          x: 0,
          y: 40
        }, {
          x: 1,
          y: 49
        }, {
          x: 2,
          y: 38
        }, {
          x: 3,
          y: 30
        }, {
          x: 4,
          y: 32
        }],
        color: '#fad732'
      }]
    });
    graph2.render(); // Graph 3
    // -----------------------------------

    var graph3 = new Rickshaw.Graph({
      element: document.querySelector("#rickshaw3"),
      renderer: 'line',
      series: [{
        data: [{
          x: 0,
          y: 40
        }, {
          x: 1,
          y: 49
        }, {
          x: 2,
          y: 38
        }, {
          x: 3,
          y: 30
        }, {
          x: 4,
          y: 32
        }],
        color: '#7266ba'
      }, {
        data: [{
          x: 0,
          y: 20
        }, {
          x: 1,
          y: 24
        }, {
          x: 2,
          y: 19
        }, {
          x: 3,
          y: 15
        }, {
          x: 4,
          y: 16
        }],
        color: '#23b7e5'
      }]
    });
    graph3.render(); // Graph 4
    // -----------------------------------

    var graph4 = new Rickshaw.Graph({
      element: document.querySelector("#rickshaw4"),
      renderer: 'bar',
      series: [{
        data: [{
          x: 0,
          y: 40
        }, {
          x: 1,
          y: 49
        }, {
          x: 2,
          y: 38
        }, {
          x: 3,
          y: 30
        }, {
          x: 4,
          y: 32
        }],
        color: '#fad732'
      }, {
        data: [{
          x: 0,
          y: 20
        }, {
          x: 1,
          y: 24
        }, {
          x: 2,
          y: 19
        }, {
          x: 3,
          y: 15
        }, {
          x: 4,
          y: 16
        }],
        color: '#ff902b'
      }]
    });
    graph4.render();
  }
})(); // SPARKLINE
// -----------------------------------


(function () {
  'use strict';

  $(initSparkline);

  function initSparkline() {
    $('[data-sparkline]').each(initSparkLine);

    function initSparkLine() {
      var $element = $(this),
          options = $element.data(),
          values = options.values && options.values.split(',');
      options.type = options.type || 'bar'; // default chart is bar

      options.disableHiddenCheck = true;
      $element.sparkline(values, options);

      if (options.resize) {
        $(window).resize(function () {
          $element.sparkline(values, options);
        });
      }
    }
  }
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
})(); // Demo Cards
// -----------------------------------


(function () {
  'use strict';

  $(initCardDemo);

  function initCardDemo() {
    /**
     * This functions show a demonstration of how to use
     * the card tools system via custom event.
     */
    var cardList = [].slice.call(document.querySelectorAll('.card.card-demo'));
    cardList.forEach(function (item) {
      item.addEventListener('card.refresh', function (event) {
        // get the card element that is refreshing
        var card = event.detail.card; // perform any action here, when it is done,
        // remove the spinner calling "removeSpinner"
        // setTimeout used to simulate async operation

        setTimeout(card.removeSpinner, 3000);
      });
      item.addEventListener('card.collapse.hide', function () {
        console.log('Card Collapse Hide');
      });
      item.addEventListener('card.collapse.show', function () {
        console.log('Card Collapse Show');
      });
      item.addEventListener('card.remove', function (event) {
        var confirm = event.detail.confirm;
        var cancel = event.detail.cancel; // perform any action  here

        console.log('Removing Card'); // Call confirm() to continue removing card
        // otherwise call cancel()

        confirm();
      });
      item.addEventListener('card.removed', function (event) {
        console.log('Removed Card');
      });
    });
  }
})(); // Nestable demo
// -----------------------------------


(function () {
  'use strict';

  $(initNestable);

  function initNestable() {
    if (!$.fn.nestable) return;

    var updateOutput = function updateOutput(e) {
      var list = e.length ? e : $(e.target),
          output = list.data('output');

      if (window.JSON) {
        output.val(window.JSON.stringify(list.nestable('serialize'))); //, null, 2));
      } else {
        output.val('JSON browser support required for this demo.');
      }
    }; // activate Nestable for list 1


    $('#nestable').nestable({
      group: 1
    }).on('change', updateOutput); // activate Nestable for list 2

    $('#nestable2').nestable({
      group: 1
    }).on('change', updateOutput); // output initial serialised data

    updateOutput($('#nestable').data('output', $('#nestable-output')));
    updateOutput($('#nestable2').data('output', $('#nestable2-output')));
    $('.js-nestable-action').on('click', function (e) {
      var target = $(e.target),
          action = target.data('action');

      if (action === 'expand-all') {
        $('.dd').nestable('expandAll');
      }

      if (action === 'collapse-all') {
        $('.dd').nestable('collapseAll');
      }
    });
  }
})();
/**=========================================================
 * Module: notify.js
 * Create toggleable notifications that fade out automatically.
 * Based on Notify addon from UIKit (http://getuikit.com/docs/addons_notify.html)
 * [data-toggle="notify"]
 * [data-options="options in json format" ]
 =========================================================*/


(function () {
  'use strict';

  $(initNotify);

  function initNotify() {
    var Selector = '[data-notify]',
        autoloadSelector = '[data-onload]',
        doc = $(document);
    $(Selector).each(function () {
      var $this = $(this),
          onload = $this.data('onload');

      if (onload !== undefined) {
        setTimeout(function () {
          notifyNow($this);
        }, 800);
      }

      $this.on('click', function (e) {
        e.preventDefault();
        notifyNow($this);
      });
    });
  }

  function notifyNow($element) {
    var message = $element.data('message'),
        options = $element.data('options');
    if (!message) $.error('Notify: No message specified');
    $.notify(message, options || {});
  }
})();
/**
 * Notify Addon definition as jQuery plugin
 * Adapted version to work with Bootstrap classes
 * More information http://getuikit.com/docs/addons_notify.html
 */


(function () {
  var containers = {},
      messages = {},
      notify = function notify(options) {
    if ($.type(options) == 'string') {
      options = {
        message: options
      };
    }

    if (arguments[1]) {
      options = $.extend(options, $.type(arguments[1]) == 'string' ? {
        status: arguments[1]
      } : arguments[1]);
    }

    return new Message(options).show();
  },
      closeAll = function closeAll(group, instantly) {
    if (group) {
      for (var id in messages) {
        if (group === messages[id].group) messages[id].close(instantly);
      }
    } else {
      for (var id in messages) {
        messages[id].close(instantly);
      }
    }
  };

  var Message = function Message(options) {
    var $this = this;
    this.options = $.extend({}, Message.defaults, options);
    this.uuid = "ID" + new Date().getTime() + "RAND" + Math.ceil(Math.random() * 100000);
    this.element = $([// alert-dismissable enables bs close icon
    '<div class="uk-notify-message alert-dismissable">', '<a class="close">&times;</a>', '<div>' + this.options.message + '</div>', '</div>'].join('')).data("notifyMessage", this); // status

    if (this.options.status) {
      this.element.addClass('alert alert-' + this.options.status);
      this.currentstatus = this.options.status;
    }

    this.group = this.options.group;
    messages[this.uuid] = this;

    if (!containers[this.options.pos]) {
      containers[this.options.pos] = $('<div class="uk-notify uk-notify-' + this.options.pos + '"></div>').appendTo('body').on("click", ".uk-notify-message", function () {
        $(this).data("notifyMessage").close();
      });
    }
  };

  $.extend(Message.prototype, {
    uuid: false,
    element: false,
    timout: false,
    currentstatus: "",
    group: false,
    show: function show() {
      if (this.element.is(":visible")) return;
      var $this = this;
      containers[this.options.pos].show().prepend(this.element);
      var marginbottom = parseInt(this.element.css("margin-bottom"), 10);
      this.element.css({
        "opacity": 0,
        "margin-top": -1 * this.element.outerHeight(),
        "margin-bottom": 0
      }).animate({
        "opacity": 1,
        "margin-top": 0,
        "margin-bottom": marginbottom
      }, function () {
        if ($this.options.timeout) {
          var closefn = function closefn() {
            $this.close();
          };

          $this.timeout = setTimeout(closefn, $this.options.timeout);
          $this.element.hover(function () {
            clearTimeout($this.timeout);
          }, function () {
            $this.timeout = setTimeout(closefn, $this.options.timeout);
          });
        }
      });
      return this;
    },
    close: function close(instantly) {
      var $this = this,
          finalize = function finalize() {
        $this.element.remove();

        if (!containers[$this.options.pos].children().length) {
          containers[$this.options.pos].hide();
        }

        delete messages[$this.uuid];
      };

      if (this.timeout) clearTimeout(this.timeout);

      if (instantly) {
        finalize();
      } else {
        this.element.animate({
          "opacity": 0,
          "margin-top": -1 * this.element.outerHeight(),
          "margin-bottom": 0
        }, function () {
          finalize();
        });
      }
    },
    content: function content(html) {
      var container = this.element.find(">div");

      if (!html) {
        return container.html();
      }

      container.html(html);
      return this;
    },
    status: function status(_status) {
      if (!_status) {
        return this.currentstatus;
      }

      this.element.removeClass('alert alert-' + this.currentstatus).addClass('alert alert-' + _status);
      this.currentstatus = _status;
      return this;
    }
  });
  Message.defaults = {
    message: "",
    status: "normal",
    timeout: 5000,
    group: null,
    pos: 'top-center'
  };
  $["notify"] = notify;
  $["notify"].message = Message;
  $["notify"].closeAll = closeAll;
  return notify;
})();
/**=========================================================
 * Module: portlet.js
 * Drag and drop any card to change its position
 * The Selector should could be applied to any object that contains
 * card, so .col-* element are ideal.
 =========================================================*/


(function () {
  'use strict';

  var STORAGE_KEY_NAME = 'jq-portletState';
  $(initPortlets);

  function initPortlets() {
    // Component is NOT optional
    if (!$.fn.sortable) return;
    var Selector = '[data-toggle="portlet"]';
    $(Selector).sortable({
      connectWith: Selector,
      items: 'div.card',
      handle: '.portlet-handler',
      opacity: 0.7,
      placeholder: 'portlet box-placeholder',
      cancel: '.portlet-cancel',
      forcePlaceholderSize: true,
      iframeFix: false,
      tolerance: 'pointer',
      helper: 'original',
      revert: 200,
      forceHelperSize: true,
      update: savePortletOrder,
      create: loadPortletOrder
    }) // optionally disables mouse selection
    //.disableSelection()
    ;
  }

  function savePortletOrder(event, ui) {
    var data = Storages.localStorage.get(STORAGE_KEY_NAME);

    if (!data) {
      data = {};
    }

    data[this.id] = $(this).sortable('toArray');

    if (data) {
      Storages.localStorage.set(STORAGE_KEY_NAME, data);
    }
  }

  function loadPortletOrder() {
    var data = Storages.localStorage.get(STORAGE_KEY_NAME);

    if (data) {
      var porletId = this.id,
          cards = data[porletId];

      if (cards) {
        var portlet = $('#' + porletId);
        $.each(cards, function (index, value) {
          $('#' + value).appendTo(portlet);
        });
      }
    }
  } // Reset porlet save state


  window.resetPorlets = function (e) {
    Storages.localStorage.remove(STORAGE_KEY_NAME); // reload the page

    window.location.reload();
  };
})(); // HTML5 Sortable demo
// -----------------------------------


(function () {
  'use strict';

  $(initSortable);

  function initSortable() {
    if (typeof sortable === 'undefined') return;
    sortable('.sortable', {
      forcePlaceholderSize: true,
      placeholder: '<div class="box-placeholder p0 m0"><div></div></div>'
    });
  }
})(); // Sweet Alert
// -----------------------------------


(function () {
  'use strict';

  $(initSweetAlert);

  function initSweetAlert() {
    $('#swal-demo1').on('click', function (e) {
      e.preventDefault();
      swal("Here's a message!");
    });
    $('#swal-demo2').on('click', function (e) {
      e.preventDefault();
      swal("Here's a message!", "It's pretty, isn't it?");
    });
    $('#swal-demo3').on('click', function (e) {
      e.preventDefault();
      swal("Good job!", "You clicked the button!", "success");
    });
    $('#swal-demo4').on('click', function (e) {
      e.preventDefault();
      swal({
        title: 'Are you sure?',
        text: 'Your will not be able to recover this imaginary file!',
        icon: 'warning',
        buttons: {
          cancel: true,
          confirm: {
            text: 'Yes, delete it!',
            value: true,
            visible: true,
            className: "bg-danger",
            closeModal: true
          }
        }
      }).then(function () {
        swal('Booyah!');
      });
    });
    $('#swal-demo5').on('click', function (e) {
      e.preventDefault();
      swal({
        title: 'Are you sure?',
        text: 'Your will not be able to recover this imaginary file!',
        icon: 'warning',
        buttons: {
          cancel: {
            text: 'No, cancel plx!',
            value: null,
            visible: true,
            className: "",
            closeModal: false
          },
          confirm: {
            text: 'Yes, delete it!',
            value: true,
            visible: true,
            className: "bg-danger",
            closeModal: false
          }
        }
      }).then(function (isConfirm) {
        if (isConfirm) {
          swal('Deleted!', 'Your imaginary file has been deleted.', 'success');
        } else {
          swal('Cancelled', 'Your imaginary file is safe :)', 'error');
        }
      });
    });
  }
})(); // Full Calendar
// -----------------------------------


(function () {
  'use strict';

  if (typeof FullCalendar === 'undefined') return; // When dom ready, init calendar and events

  $(initExternalEvents);
  $(initFullCalendar);

  function initFullCalendar() {
    var Calendar = FullCalendar.Calendar;
    var Draggable = FullCalendarInteraction.Draggable;
    /* initialize the external events */

    var containerEl = document.getElementById('external-events-list');
    new Draggable(containerEl, {
      itemSelector: '.fce-event',
      eventData: function eventData(eventEl) {
        return {
          title: eventEl.innerText.trim()
        };
      }
    });
    /* initialize the calendar */

    var calendarEl = document.getElementById('calendar');
    var calendar = new Calendar(calendarEl, {
      events: createDemoEvents(),
      plugins: ['interaction', 'dayGrid', 'timeGrid', 'list', 'bootstrap'],
      themeSystem: 'bootstrap',
      header: {
        left: 'prev,next today',
        center: 'title',
        right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
      },
      editable: true,
      droppable: true,
      // this allows things to be dropped onto the calendar
      eventReceive: function eventReceive(info) {
        var styles = getComputedStyle(info.draggedEl);
        info.event.setProp('backgroundColor', styles.backgroundColor);
        info.event.setProp('borderColor', styles.borderColor); // is the "remove after drop" checkbox checked?

        if (document.getElementById('drop-remove').checked) {
          // if so, remove the element from the "Draggable Events" list
          info.draggedEl.parentNode.removeChild(info.draggedEl);
        }
      }
    });
    calendar.render();
  }

  function initExternalEvents() {
    var colorSelectorContainer = document.getElementById('external-event-color-selector');
    var addEventButton = document.getElementById('external-event-add-btn');
    var eventNameInput = document.getElementById('external-event-name');
    var colorSelectors = [].slice.call(colorSelectorContainer.querySelectorAll('.circle'));
    var currentSelector = colorSelectorContainer.querySelector('.circle'); // select first as default

    var containerEl = document.getElementById('external-events-list'); // control the color selector selectable behavior

    colorSelectors.forEach(function (sel) {
      sel.addEventListener('click', selectColorSelector(sel));
    }); // Create and add a new event to the list

    addEventButton.addEventListener('click', addNewExternalEvent);

    function selectColorSelector(sel) {
      return function (e) {
        // deselect all
        colorSelectors.forEach(unselectAllColorSelector); // select current

        sel.classList.add('selected');
        currentSelector = sel;
      };
    }

    function unselectAllColorSelector(el) {
      el.classList.remove('selected');
    }

    function addNewExternalEvent() {
      var name = eventNameInput.value;

      if (name) {
        var el = createElement(currentSelector);
        el.innerText = name;
        containerEl.insertBefore(el, containerEl.firstChild); // preppend
      }
    }

    function createElement(baseElement) {
      var styles = getComputedStyle(currentSelector);
      var element = document.createElement('div');
      element.style.backgroundColor = styles.backgroundColor;
      element.style.borderColor = styles.borderColor;
      element.style.color = '#fff';
      element.className = 'fce-event'; // make draggable

      return element;
    }
  }
  /**
   * Creates an array of events to display in the first load of the calendar
   * Wrap into this function a request to a source to get via ajax the stored events
   * @return Array The array with the events
   */


  function createDemoEvents() {
    // Date for the calendar events (dummy data)
    var date = new Date();
    var d = date.getDate(),
        m = date.getMonth(),
        y = date.getFullYear();
    return [{
      title: 'All Day Event',
      start: new Date(y, m, 1),
      backgroundColor: '#f56954',
      //red
      borderColor: '#f56954' //red

    }, {
      title: 'Long Event',
      start: new Date(y, m, d - 5),
      end: new Date(y, m, d - 2),
      backgroundColor: '#f39c12',
      //yellow
      borderColor: '#f39c12' //yellow

    }, {
      title: 'Meeting',
      start: new Date(y, m, d, 10, 30),
      allDay: false,
      backgroundColor: '#0073b7',
      //Blue
      borderColor: '#0073b7' //Blue

    }, {
      title: 'Lunch',
      start: new Date(y, m, d, 12, 0),
      end: new Date(y, m, d, 14, 0),
      allDay: false,
      backgroundColor: '#00c0ef',
      //Info (aqua)
      borderColor: '#00c0ef' //Info (aqua)

    }, {
      title: 'Birthday Party',
      start: new Date(y, m, d + 1, 19, 0),
      end: new Date(y, m, d + 1, 22, 30),
      allDay: false,
      backgroundColor: '#00a65a',
      //Success (green)
      borderColor: '#00a65a' //Success (green)

    }, {
      title: 'Open Google',
      start: new Date(y, m, 28),
      end: new Date(y, m, 29),
      url: '//google.com/',
      backgroundColor: '#3c8dbc',
      //Primary (light-blue)
      borderColor: '#3c8dbc' //Primary (light-blue)

    }];
  }
})(); // JQCloud
// -----------------------------------


(function () {
  'use strict';

  $(initWordCloud);

  function initWordCloud() {
    if (!$.fn.jQCloud) return; //Create an array of word objects, each representing a word in the cloud

    var word_array = [{
      text: 'Lorem',
      weight: 13
      /*link: 'http://themicon.co'*/

    }, {
      text: 'Ipsum',
      weight: 10.5
    }, {
      text: 'Dolor',
      weight: 9.4
    }, {
      text: 'Sit',
      weight: 8
    }, {
      text: 'Amet',
      weight: 6.2
    }, {
      text: 'Consectetur',
      weight: 5
    }, {
      text: 'Adipiscing',
      weight: 5
    }, {
      text: 'Sit',
      weight: 8
    }, {
      text: 'Amet',
      weight: 6.2
    }, {
      text: 'Consectetur',
      weight: 5
    }, {
      text: 'Adipiscing',
      weight: 5
    }];
    $("#jqcloud").jQCloud(word_array, {
      width: 240,
      height: 200,
      steps: 7
    });
  }
})(); // Search Results
// -----------------------------------


(function () {
  'use strict';

  $(initSearch);

  function initSearch() {
    if (!$.fn.slider) return;
    if (!$.fn.chosen) return;
    if (!$.fn.datepicker) return; // BOOTSTRAP SLIDER CTRL
    // -----------------------------------

    $('[data-ui-slider]').slider(); // CHOSEN
    // -----------------------------------

    $('.chosen-select').chosen(); // DATETIMEPICKER
    // -----------------------------------

    $('#datetimepicker').datepicker({
      orientation: 'bottom',
      icons: {
        time: 'fa fa-clock-o',
        date: 'fa fa-calendar',
        up: 'fa fa-chevron-up',
        down: 'fa fa-chevron-down',
        previous: 'fa fa-chevron-left',
        next: 'fa fa-chevron-right',
        today: 'fa fa-crosshairs',
        clear: 'fa fa-trash'
      }
    });
  }
})(); // Color picker
// -----------------------------------


(function () {
  'use strict';

  $(initColorPicker);

  function initColorPicker() {
    if (!$.fn.colorpicker) return;
    $('.demo-colorpicker').colorpicker();
    $('#demo_selectors').colorpicker({
      colorSelectors: {
        'default': '#777777',
        'primary': APP_COLORS['primary'],
        'success': APP_COLORS['success'],
        'info': APP_COLORS['info'],
        'warning': APP_COLORS['warning'],
        'danger': APP_COLORS['danger']
      }
    });
  }
})(); // Forms Demo
// -----------------------------------


(function () {
  'use strict';

  $(initFormsDemo);

  function initFormsDemo() {
    if (!$.fn.slider) return;
    if (!$.fn.chosen) return;
    if (!$.fn.inputmask) return;
    if (!$.fn.filestyle) return;
    if (!$.fn.wysiwyg) return;
    if (!$.fn.datepicker) return; // BOOTSTRAP SLIDER CTRL
    // -----------------------------------

    $('[data-ui-slider]').slider(); // CHOSEN
    // -----------------------------------

    $('.chosen-select').chosen(); // MASKED
    // -----------------------------------

    $('[data-masked]').inputmask(); // FILESTYLE
    // -----------------------------------

    $('.filestyle').filestyle(); // WYSIWYG
    // -----------------------------------

    $('.wysiwyg').wysiwyg(); // DATETIMEPICKER
    // -----------------------------------

    $('#datetimepicker1').datepicker({
      orientation: 'bottom',
      icons: {
        time: 'fa fa-clock-o',
        date: 'fa fa-calendar',
        up: 'fa fa-chevron-up',
        down: 'fa fa-chevron-down',
        previous: 'fa fa-chevron-left',
        next: 'fa fa-chevron-right',
        today: 'fa fa-crosshairs',
        clear: 'fa fa-trash'
      }
    }); // only time

    $('#datetimepicker2').datepicker({
      format: 'mm-dd-yyyy'
    });
  }
})();
/**=========================================================
 * Module: Image Cropper
 =========================================================*/


(function () {
  'use strict';

  $(initImageCropper);

  function initImageCropper() {
    if (!$.fn.cropper) return;
    var $image = $('.img-container > img'),
        $dataX = $('#dataX'),
        $dataY = $('#dataY'),
        $dataHeight = $('#dataHeight'),
        $dataWidth = $('#dataWidth'),
        $dataRotate = $('#dataRotate'),
        options = {
      // data: {
      //   x: 420,
      //   y: 60,
      //   width: 640,
      //   height: 360
      // },
      // strict: false,
      // responsive: false,
      // checkImageOrigin: false
      // modal: false,
      // guides: false,
      // highlight: false,
      // background: false,
      // autoCrop: false,
      // autoCropArea: 0.5,
      // dragCrop: false,
      // movable: false,
      // rotatable: false,
      // zoomable: false,
      // touchDragZoom: false,
      // mouseWheelZoom: false,
      // cropBoxMovable: false,
      // cropBoxResizable: false,
      // doubleClickToggle: false,
      // minCanvasWidth: 320,
      // minCanvasHeight: 180,
      // minCropBoxWidth: 160,
      // minCropBoxHeight: 90,
      // minContainerWidth: 320,
      // minContainerHeight: 180,
      // build: null,
      // built: null,
      // dragstart: null,
      // dragmove: null,
      // dragend: null,
      // zoomin: null,
      // zoomout: null,
      aspectRatio: 16 / 9,
      preview: '.img-preview',
      crop: function crop(data) {
        $dataX.val(Math.round(data.x));
        $dataY.val(Math.round(data.y));
        $dataHeight.val(Math.round(data.height));
        $dataWidth.val(Math.round(data.width));
        $dataRotate.val(Math.round(data.rotate));
      }
    };
    $image.on({
      'build.cropper': function buildCropper(e) {
        console.log(e.type);
      },
      'built.cropper': function builtCropper(e) {
        console.log(e.type);
      },
      'dragstart.cropper': function dragstartCropper(e) {
        console.log(e.type, e.dragType);
      },
      'dragmove.cropper': function dragmoveCropper(e) {
        console.log(e.type, e.dragType);
      },
      'dragend.cropper': function dragendCropper(e) {
        console.log(e.type, e.dragType);
      },
      'zoomin.cropper': function zoominCropper(e) {
        console.log(e.type);
      },
      'zoomout.cropper': function zoomoutCropper(e) {
        console.log(e.type);
      },
      'change.cropper': function changeCropper(e) {
        console.log(e.type);
      }
    }).cropper(options); // Methods

    $(document.body).on('click', '[data-method]', function () {
      var data = $(this).data(),
          $target,
          result;

      if (!$image.data('cropper')) {
        return;
      }

      if (data.method) {
        data = $.extend({}, data); // Clone a new one

        if (typeof data.target !== 'undefined') {
          $target = $(data.target);

          if (typeof data.option === 'undefined') {
            try {
              data.option = JSON.parse($target.val());
            } catch (e) {
              console.log(e.message);
            }
          }
        }

        result = $image.cropper(data.method, data.option);

        if (data.method === 'getCroppedCanvas') {
          $('#getCroppedCanvasModal').modal().find('.modal-body').html(result);
        }

        if ($.isPlainObject(result) && $target) {
          try {
            $target.val(JSON.stringify(result));
          } catch (e) {
            console.log(e.message);
          }
        }
      }
    }).on('keydown', function (e) {
      if (!$image.data('cropper')) {
        return;
      }

      switch (e.which) {
        case 37:
          e.preventDefault();
          $image.cropper('move', -1, 0);
          break;

        case 38:
          e.preventDefault();
          $image.cropper('move', 0, -1);
          break;

        case 39:
          e.preventDefault();
          $image.cropper('move', 1, 0);
          break;

        case 40:
          e.preventDefault();
          $image.cropper('move', 0, 1);
          break;
      }
    }); // Import image

    var $inputImage = $('#inputImage'),
        URL = window.URL || window.webkitURL,
        blobURL;

    if (URL) {
      $inputImage.change(function () {
        var files = this.files,
            file;

        if (!$image.data('cropper')) {
          return;
        }

        if (files && files.length) {
          file = files[0];

          if (/^image\/\w+$/.test(file.type)) {
            blobURL = URL.createObjectURL(file);
            $image.one('built.cropper', function () {
              URL.revokeObjectURL(blobURL); // Revoke when load complete
            }).cropper('reset').cropper('replace', blobURL);
            $inputImage.val('');
          } else {
            alert('Please choose an image file.');
          }
        }
      });
    } else {
      $inputImage.parent().remove();
    } // Options


    $('.docs-options :checkbox').on('change', function () {
      var $this = $(this);

      if (!$image.data('cropper')) {
        return;
      }

      options[$this.val()] = $this.prop('checked');
      $image.cropper('destroy').cropper(options);
    }); // Tooltips

    $('[data-toggle="tooltip"]').tooltip();
  }
})(); // Select2
// -----------------------------------


(function () {
  'use strict';

  $(initSelect2);

  function initSelect2() {
    if (!$.fn.select2) return; // Select 2

    $('#select2-1').select2({
      theme: 'bootstrap4'
    });
    $('#select2-2').select2({
      theme: 'bootstrap4'
    });
    $('#select2-3').select2({
      theme: 'bootstrap4'
    });
    $('#select2-4').select2({
      placeholder: 'Select a state',
      allowClear: true,
      theme: 'bootstrap4'
    });
  }
})();

(function () {
  'use strict';

  if (typeof Dropzone === 'undefined') return; // Prevent Dropzone from auto discovering
  // This is useful when you want to create the
  // Dropzone programmatically later

  Dropzone.autoDiscover = false;
  $(initDropzone);

  function initDropzone() {
    // Dropzone settings
    var dropzoneOptions = {
      autoProcessQueue: false,
      uploadMultiple: true,
      parallelUploads: 100,
      maxFiles: 100,
      dictDefaultMessage: '<em class="fa fa-upload text-muted"></em><br>Drop files here to upload',
      // default messages before first drop
      paramName: 'file',
      // The name that will be used to transfer the file
      maxFilesize: 2,
      // MB
      addRemoveLinks: true,
      accept: function accept(file, done) {
        if (file.name === 'justinbieber.jpg') {
          done('Naha, you dont. :)');
        } else {
          done();
        }
      },
      init: function init() {
        var dzHandler = this;
        this.element.querySelector('button[type=submit]').addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          dzHandler.processQueue();
        });
        this.on('addedfile', function (file) {
          console.log('Added file: ' + file.name);
        });
        this.on('removedfile', function (file) {
          console.log('Removed file: ' + file.name);
        });
        this.on('sendingmultiple', function () {});
        this.on('successmultiple', function ()
        /*files, response*/
        {});
        this.on('errormultiple', function ()
        /*files, response*/
        {});
      }
    };
    var dropzoneArea = new Dropzone('#dropzone-area', dropzoneOptions);
  }
})(); // Forms Demo
// -----------------------------------


(function () {
  'use strict';

  $(initWizard);

  function initWizard() {
    if (!$.fn.validate) return; // FORM EXAMPLE
    // -----------------------------------

    var form = $("#example-form");
    form.validate({
      errorPlacement: function errorPlacement(error, element) {
        element.before(error);
      },
      rules: {
        confirm: {
          equalTo: "#password"
        }
      }
    });
    form.children("div").steps({
      headerTag: "h4",
      bodyTag: "fieldset",
      transitionEffect: "slideLeft",
      onStepChanging: function onStepChanging(event, currentIndex, newIndex) {
        form.validate().settings.ignore = ":disabled,:hidden";
        return form.valid();
      },
      onFinishing: function onFinishing(event, currentIndex) {
        form.validate().settings.ignore = ":disabled";
        return form.valid();
      },
      onFinished: function onFinished(event, currentIndex) {
        alert("Submitted!"); // Submit form

        $(this).submit();
      }
    }); // VERTICAL
    // -----------------------------------

    $("#example-vertical").steps({
      headerTag: "h4",
      bodyTag: "section",
      transitionEffect: "slideLeft",
      stepsOrientation: "vertical"
    });
  }
})(); // Xeditable Demo
// -----------------------------------


(function () {
  'use strict';

  $(initXEditable);

  function initXEditable() {
    if (!$.fn.editable) return; // Font Awesome support

    $.fn.editableform.buttons = '<button type="submit" class="btn btn-primary btn-sm editable-submit">' + '<i class="fa fa-fw fa-check"></i>' + '</button>' + '<button type="button" class="btn btn-default btn-sm editable-cancel">' + '<i class="fa fa-fw fa-times"></i>' + '</button>'; //defaults
    //$.fn.editable.defaults.url = 'url/to/server';
    //enable / disable

    $('#enable').click(function () {
      $('#user .editable').editable('toggleDisabled');
    }); //editables

    $('#username').editable({
      // url: 'url/to/server',
      type: 'text',
      pk: 1,
      name: 'username',
      title: 'Enter username',
      mode: 'inline'
    });
    $('#firstname').editable({
      validate: function validate(value) {
        if ($.trim(value) === '') return 'This field is required';
      },
      mode: 'inline'
    });
    $('#sex').editable({
      prepend: "not selected",
      source: [{
        value: 1,
        text: 'Male'
      }, {
        value: 2,
        text: 'Female'
      }],
      display: function display(value, sourceData) {
        var colors = {
          "": "gray",
          1: "green",
          2: "blue"
        },
            elem = $.grep(sourceData, function (o) {
          return o.value == value;
        });

        if (elem.length) {
          $(this).text(elem[0].text).css("color", colors[value]);
        } else {
          $(this).empty();
        }
      },
      mode: 'inline'
    });
    $('#status').editable({
      mode: 'inline'
    });
    $('#group').editable({
      showbuttons: false,
      mode: 'inline'
    });
    $('#dob').editable({
      mode: 'inline'
    });
    $('#event').editable({
      placement: 'right',
      combodate: {
        firstItem: 'name'
      },
      mode: 'inline'
    });
    $('#comments').editable({
      showbuttons: 'bottom',
      mode: 'inline'
    });
    $('#note').editable({
      mode: 'inline'
    });
    $('#pencil').click(function (e) {
      e.stopPropagation();
      e.preventDefault();
      $('#note').editable('toggle');
    });
    $('#user .editable').on('hidden', function (e, reason) {
      if (reason === 'save' || reason === 'nochange') {
        var $next = $(this).closest('tr').next().find('.editable');

        if ($('#autoopen').is(':checked')) {
          setTimeout(function () {
            $next.editable('show');
          }, 300);
        } else {
          $next.focus();
        }
      }
    }); // TABLE
    // -----------------------------------

    $('#users a').editable({
      type: 'text',
      name: 'username',
      title: 'Enter username',
      mode: 'inline'
    });
  }
})();
/**=========================================================
 * Module: gmap.js
 * Init Google Map plugin
 =========================================================*/


(function () {
  'use strict';

  $(initGoogleMaps); // -------------------------
  // Map Style definition
  // -------------------------
  // Get more styles from http://snazzymaps.com/style/29/light-monochrome
  // - Just replace and assign to 'MapStyles' the new style array

  var MapStyles = [{
    featureType: 'water',
    stylers: [{
      visibility: 'on'
    }, {
      color: '#bdd1f9'
    }]
  }, {
    featureType: 'all',
    elementType: 'labels.text.fill',
    stylers: [{
      color: '#334165'
    }]
  }, {
    featureType: 'landscape',
    stylers: [{
      color: '#e9ebf1'
    }]
  }, {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{
      color: '#c5c6c6'
    }]
  }, {
    featureType: 'road.arterial',
    elementType: 'geometry',
    stylers: [{
      color: '#fff'
    }]
  }, {
    featureType: 'road.local',
    elementType: 'geometry',
    stylers: [{
      color: '#fff'
    }]
  }, {
    featureType: 'transit',
    elementType: 'geometry',
    stylers: [{
      color: '#d8dbe0'
    }]
  }, {
    featureType: 'poi',
    elementType: 'geometry',
    stylers: [{
      color: '#cfd5e0'
    }]
  }, {
    featureType: 'administrative',
    stylers: [{
      visibility: 'on'
    }, {
      lightness: 33
    }]
  }, {
    featureType: 'poi.park',
    elementType: 'labels',
    stylers: [{
      visibility: 'on'
    }, {
      lightness: 20
    }]
  }, {
    featureType: 'road',
    stylers: [{
      color: '#d8dbe0',
      lightness: 20
    }]
  }];

  function initGoogleMaps() {
    if (!$.fn.gMap) return;
    var mapSelector = '[data-gmap]';
    var gMapRefs = [];
    $(mapSelector).each(function () {
      var $this = $(this),
          addresses = $this.data('address') && $this.data('address').split(';'),
          titles = $this.data('title') && $this.data('title').split(';'),
          zoom = $this.data('zoom') || 14,
          maptype = $this.data('maptype') || 'ROADMAP',
          // or 'TERRAIN'
      markers = [];

      if (addresses) {
        for (var a in addresses) {
          if (typeof addresses[a] == 'string') {
            markers.push({
              address: addresses[a],
              html: titles && titles[a] || '',
              popup: true
              /* Always popup */

            });
          }
        }

        var options = {
          controls: {
            panControl: true,
            zoomControl: true,
            mapTypeControl: true,
            scaleControl: true,
            streetViewControl: true,
            overviewMapControl: true
          },
          scrollwheel: false,
          maptype: maptype,
          markers: markers,
          zoom: zoom // More options https://github.com/marioestrada/jQuery-gMap

        };
        var gMap = $this.gMap(options);
        var ref = gMap.data('gMap.reference'); // save in the map references list

        gMapRefs.push(ref); // set the styles

        if ($this.data('styled') !== undefined) {
          ref.setOptions({
            styles: MapStyles
          });
        }
      }
    }); //each
  }
})(); // jVectorMap
// -----------------------------------


(function () {
  'use strict';

  $(initVectorMap);

  function initVectorMap() {
    var element = $('[data-vector-map]');
    var seriesData = {
      'CA': 11100,
      // Canada
      'DE': 2510,
      // Germany
      'FR': 3710,
      // France
      'AU': 5710,
      // Australia
      'GB': 8310,
      // Great Britain
      'RU': 9310,
      // Russia
      'BR': 6610,
      // Brazil
      'IN': 7810,
      // India
      'CN': 4310,
      // China
      'US': 839,
      // USA
      'SA': 410 // Saudi Arabia

    };
    var markersData = [{
      latLng: [41.90, 12.45],
      name: 'Vatican City'
    }, {
      latLng: [43.73, 7.41],
      name: 'Monaco'
    }, {
      latLng: [-0.52, 166.93],
      name: 'Nauru'
    }, {
      latLng: [-8.51, 179.21],
      name: 'Tuvalu'
    }, {
      latLng: [7.11, 171.06],
      name: 'Marshall Islands'
    }, {
      latLng: [17.3, -62.73],
      name: 'Saint Kitts and Nevis'
    }, {
      latLng: [3.2, 73.22],
      name: 'Maldives'
    }, {
      latLng: [35.88, 14.5],
      name: 'Malta'
    }, {
      latLng: [41.0, -71.06],
      name: 'New England'
    }, {
      latLng: [12.05, -61.75],
      name: 'Grenada'
    }, {
      latLng: [13.16, -59.55],
      name: 'Barbados'
    }, {
      latLng: [17.11, -61.85],
      name: 'Antigua and Barbuda'
    }, {
      latLng: [-4.61, 55.45],
      name: 'Seychelles'
    }, {
      latLng: [7.35, 134.46],
      name: 'Palau'
    }, {
      latLng: [42.5, 1.51],
      name: 'Andorra'
    }];
    new VectorMap(element, seriesData, markersData);
  }
})(); // JVECTOR MAP
// -----------------------------------


(function () {
  'use strict'; // Allow Global access

  window.VectorMap = VectorMap;
  var defaultColors = {
    markerColor: '#23b7e5',
    // the marker points
    bgColor: 'transparent',
    // the background
    scaleColors: ['#878c9a'],
    // the color of the region in the serie
    regionFill: '#bbbec6' // the base region color

  };

  function VectorMap(element, seriesData, markersData) {
    if (!element || !element.length) return;
    var attrs = element.data(),
        mapHeight = attrs.height || '300',
        options = {
      markerColor: attrs.markerColor || defaultColors.markerColor,
      bgColor: attrs.bgColor || defaultColors.bgColor,
      scale: attrs.scale || 1,
      scaleColors: attrs.scaleColors || defaultColors.scaleColors,
      regionFill: attrs.regionFill || defaultColors.regionFill,
      mapName: attrs.mapName || 'world_mill_en'
    };
    element.css('height', mapHeight);
    init(element, options, seriesData, markersData);

    function init($element, opts, series, markers) {
      $element.vectorMap({
        map: opts.mapName,
        backgroundColor: opts.bgColor,
        zoomMin: 1,
        zoomMax: 8,
        zoomOnScroll: false,
        regionStyle: {
          initial: {
            'fill': opts.regionFill,
            'fill-opacity': 1,
            'stroke': 'none',
            'stroke-width': 1.5,
            'stroke-opacity': 1
          },
          hover: {
            'fill-opacity': 0.8
          },
          selected: {
            fill: 'blue'
          },
          selectedHover: {}
        },
        focusOn: {
          x: 0.4,
          y: 0.6,
          scale: opts.scale
        },
        markerStyle: {
          initial: {
            fill: opts.markerColor,
            stroke: opts.markerColor
          }
        },
        onRegionLabelShow: function onRegionLabelShow(e, el, code) {
          if (series && series[code]) el.html(el.html() + ': ' + series[code] + ' visitors');
        },
        markers: markers,
        series: {
          regions: [{
            values: series,
            scale: opts.scaleColors,
            normalizeFunction: 'polynomial'
          }]
        }
      });
    } // end init

  }

  ;
})();
/**
 * Used for user pages
 * Login and Register
 */


(function () {
  'use strict';

  $(initParsleyForPages);

  function initParsleyForPages() {
    // Parsley options setup for bootstrap validation classes
    var parsleyOptions = {
      errorClass: 'is-invalid',
      successClass: 'is-valid',
      classHandler: function classHandler(ParsleyField) {
        var el = ParsleyField.$element.parents('.form-group').find('input');
        if (!el.length) // support custom checkbox
          el = ParsleyField.$element.parents('.c-checkbox').find('label');
        return el;
      },
      errorsContainer: function errorsContainer(ParsleyField) {
        return ParsleyField.$element.parents('.form-group');
      },
      errorsWrapper: '<div class="text-help">',
      errorTemplate: '<div></div>'
    }; // Login form validation with Parsley

    var loginForm = $("#loginForm");
    if (loginForm.length) loginForm.parsley(parsleyOptions); // Register form validation with Parsley

    var registerForm = $("#registerForm");
    if (registerForm.length) registerForm.parsley(parsleyOptions);
  }
})(); // BOOTGRID
// -----------------------------------


(function () {
  'use strict';

  $(initBootgrid);

  function initBootgrid() {
    if (!$.fn.bootgrid) return;
    $('#bootgrid-basic').bootgrid({
      templates: {
        // templates for BS4
        actionButton: '<button class="btn btn-secondary" type="button" title="{{ctx.text}}">{{ctx.content}}</button>',
        actionDropDown: '<div class="{{css.dropDownMenu}}"><button class="btn btn-secondary dropdown-toggle dropdown-toggle-nocaret" type="button" data-toggle="dropdown"><span class="{{css.dropDownMenuText}}">{{ctx.content}}</span></button><ul class="{{css.dropDownMenuItems}}" role="menu"></ul></div>',
        actionDropDownItem: '<li class="dropdown-item"><a href="" data-action="{{ctx.action}}" class="dropdown-link {{css.dropDownItemButton}}">{{ctx.text}}</a></li>',
        actionDropDownCheckboxItem: '<li class="dropdown-item"><label class="dropdown-item p-0"><input name="{{ctx.name}}" type="checkbox" value="1" class="{{css.dropDownItemCheckbox}}" {{ctx.checked}} /> {{ctx.label}}</label></li>',
        paginationItem: '<li class="page-item {{ctx.css}}"><a href="" data-page="{{ctx.page}}" class="page-link {{css.paginationButton}}">{{ctx.text}}</a></li>'
      }
    });
    $('#bootgrid-selection').bootgrid({
      selection: true,
      multiSelect: true,
      rowSelect: true,
      keepSelection: true,
      templates: {
        select: '<div class="custom-control custom-checkbox">' + '<input type="{{ctx.type}}" class="custom-control-input {{css.selectBox}}" id="customCheck1" value="{{ctx.value}}" {{ctx.checked}}>' + '<label class="custom-control-label" for="customCheck1"></label>' + '</div>',
        // templates for BS4
        actionButton: '<button class="btn btn-secondary" type="button" title="{{ctx.text}}">{{ctx.content}}</button>',
        actionDropDown: '<div class="{{css.dropDownMenu}}"><button class="btn btn-secondary dropdown-toggle dropdown-toggle-nocaret" type="button" data-toggle="dropdown"><span class="{{css.dropDownMenuText}}">{{ctx.content}}</span></button><ul class="{{css.dropDownMenuItems}}" role="menu"></ul></div>',
        actionDropDownItem: '<li class="dropdown-item"><a href="" data-action="{{ctx.action}}" class="dropdown-link {{css.dropDownItemButton}}">{{ctx.text}}</a></li>',
        actionDropDownCheckboxItem: '<li class="dropdown-item"><label class="dropdown-item p-0"><input name="{{ctx.name}}" type="checkbox" value="1" class="{{css.dropDownItemCheckbox}}" {{ctx.checked}} /> {{ctx.label}}</label></li>',
        paginationItem: '<li class="page-item {{ctx.css}}"><a href="" data-page="{{ctx.page}}" class="page-link {{css.paginationButton}}">{{ctx.text}}</a></li>'
      }
    });
    var grid = $('#bootgrid-command').bootgrid({
      formatters: {
        commands: function commands(column, row) {
          return '<button type="button" class="btn btn-sm btn-info mr-2 command-edit" data-row-id="' + row.id + '"><em class="fa fa-edit fa-fw"></em></button>' + '<button type="button" class="btn btn-sm btn-danger command-delete" data-row-id="' + row.id + '"><em class="fa fa-trash fa-fw"></em></button>';
        }
      },
      templates: {
        // templates for BS4
        actionButton: '<button class="btn btn-secondary" type="button" title="{{ctx.text}}">{{ctx.content}}</button>',
        actionDropDown: '<div class="{{css.dropDownMenu}}"><button class="btn btn-secondary dropdown-toggle dropdown-toggle-nocaret" type="button" data-toggle="dropdown"><span class="{{css.dropDownMenuText}}">{{ctx.content}}</span></button><ul class="{{css.dropDownMenuItems}}" role="menu"></ul></div>',
        actionDropDownItem: '<li class="dropdown-item"><a href="" data-action="{{ctx.action}}" class="dropdown-link {{css.dropDownItemButton}}">{{ctx.text}}</a></li>',
        actionDropDownCheckboxItem: '<li class="dropdown-item"><label class="dropdown-item p-0"><input name="{{ctx.name}}" type="checkbox" value="1" class="{{css.dropDownItemCheckbox}}" {{ctx.checked}} /> {{ctx.label}}</label></li>',
        paginationItem: '<li class="page-item {{ctx.css}}"><a href="" data-page="{{ctx.page}}" class="page-link {{css.paginationButton}}">{{ctx.text}}</a></li>'
      }
    }).on('loaded.rs.jquery.bootgrid', function () {
      /* Executes after data is loaded and rendered */
      grid.find('.command-edit').on('click', function () {
        console.log('You pressed edit on row: ' + $(this).data('row-id'));
      }).end().find('.command-delete').on('click', function () {
        console.log('You pressed delete on row: ' + $(this).data('row-id'));
      });
    });
  }
})(); // DATATABLES
// -----------------------------------


(function () {
  'use strict';

  $(initDatatables);

  function initDatatables() {
    if (!$.fn.DataTable) return; // Zero configuration

    $('#datatable1').DataTable({
      'paging': true,
      // Table pagination
      'ordering': true,
      // Column ordering
      'info': true,
      // Bottom left status text
      responsive: true,
      // Text translation options
      // Note the required keywords between underscores (e.g _MENU_)
      oLanguage: {
        sSearch: '<em class="fas fa-search"></em>',
        sLengthMenu: '_MENU_ records per page',
        info: 'Showing page _PAGE_ of _PAGES_',
        zeroRecords: 'Nothing found - sorry',
        infoEmpty: 'No records available',
        infoFiltered: '(filtered from _MAX_ total records)',
        oPaginate: {
          sNext: '<em class="fa fa-caret-right"></em>',
          sPrevious: '<em class="fa fa-caret-left"></em>'
        }
      }
    }); // Filter

    $('#datatable2').DataTable({
      'paging': true,
      // Table pagination
      'ordering': true,
      // Column ordering
      'info': true,
      // Bottom left status text
      responsive: true,
      // Text translation options
      // Note the required keywords between underscores (e.g _MENU_)
      oLanguage: {
        sSearch: 'Search all columns:',
        sLengthMenu: '_MENU_ records per page',
        info: 'Showing page _PAGE_ of _PAGES_',
        zeroRecords: 'Nothing found - sorry',
        infoEmpty: 'No records available',
        infoFiltered: '(filtered from _MAX_ total records)',
        oPaginate: {
          sNext: '<em class="fa fa-caret-right"></em>',
          sPrevious: '<em class="fa fa-caret-left"></em>'
        }
      },
      // Datatable Buttons setup
      dom: 'Bfrtip',
      buttons: [{
        extend: 'copy',
        className: 'btn-info'
      }, {
        extend: 'csv',
        className: 'btn-info'
      }, {
        extend: 'excel',
        className: 'btn-info',
        title: 'XLS-File'
      }, {
        extend: 'pdf',
        className: 'btn-info',
        title: $('title').text()
      }, {
        extend: 'print',
        className: 'btn-info'
      }]
    });
    $('#datatable3').DataTable({
      'paging': true,
      // Table pagination
      'ordering': true,
      // Column ordering
      'info': true,
      // Bottom left status text
      responsive: true,
      // Text translation options
      // Note the required keywords between underscores (e.g _MENU_)
      oLanguage: {
        sSearch: 'Search all columns:',
        sLengthMenu: '_MENU_ records per page',
        info: 'Showing page _PAGE_ of _PAGES_',
        zeroRecords: 'Nothing found - sorry',
        infoEmpty: 'No records available',
        infoFiltered: '(filtered from _MAX_ total records)',
        oPaginate: {
          sNext: '<em class="fa fa-caret-right"></em>',
          sPrevious: '<em class="fa fa-caret-left"></em>'
        }
      },
      // Datatable key setup
      keys: true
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
//# sourceMappingURL=data:application/json;charset=utf8;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbIndyYXBwZXIuanMiLCJhcHAuaW5pdC5qcyIsImNoYXJ0cy9jaGFydC1rbm9iLmpzIiwiY2hhcnRzL2NoYXJ0LmpzIiwiY2hhcnRzL2NoYXJ0aXN0LmpzIiwiY2hhcnRzL2Vhc3lwaWVjaGFydC5qcyIsImNoYXJ0cy9mbG90LmpzIiwiY2hhcnRzL21vcnJpcy5qcyIsImNoYXJ0cy9yaWNrc2hhdy5qcyIsImNoYXJ0cy9zcGFya2xpbmUuanMiLCJjb21tb24vYm9vdHN0cmFwLXN0YXJ0LmpzIiwiY29tbW9uL2NhcmQtdG9vbHMuanMiLCJjb21tb24vY29uc3RhbnRzLmpzIiwiY29tbW9uL2Z1bGxzY3JlZW4uanMiLCJjb21tb24vbG9hZC1jc3MuanMiLCJjb21tb24vbG9jYWxpemUuanMiLCJjb21tb24vbmF2YmFyLXNlYXJjaC5qcyIsImNvbW1vbi9ub3cuanMiLCJjb21tb24vcnRsLmpzIiwiY29tbW9uL3NpZGViYXIuanMiLCJjb21tb24vc2xpbXNjcm9sbC5qcyIsImNvbW1vbi90YWJsZS1jaGVja2FsbC5qcyIsImNvbW1vbi90b2dnbGUtc3RhdGUuanMiLCJjb21tb24vdHJpZ2dlci1yZXNpemUuanMiLCJlbGVtZW50cy9jYXJkcy5qcyIsImVsZW1lbnRzL25lc3RhYmxlLmpzIiwiZWxlbWVudHMvbm90aWZ5LmpzIiwiZWxlbWVudHMvcG9ybGV0cy5qcyIsImVsZW1lbnRzL3NvcnRhYmxlLmpzIiwiZWxlbWVudHMvc3dlZXRhbGVydC5qcyIsImV4dHJhcy9jYWxlbmRhci5qcyIsImV4dHJhcy9qcWNsb3VkLmpzIiwiZXh0cmFzL3NlYXJjaC5qcyIsImZvcm1zL2NvbG9yLXBpY2tlci5qcyIsImZvcm1zL2Zvcm1zLmpzIiwiZm9ybXMvaW1hZ2Vjcm9wLmpzIiwiZm9ybXMvc2VsZWN0Mi5qcyIsImZvcm1zL3VwbG9hZC5qcyIsImZvcm1zL3dpemFyZC5qcyIsImZvcm1zL3hlZGl0YWJsZS5qcyIsIm1hcHMvZ21hcC5qcyIsIm1hcHMvdmVjdG9yLm1hcC5kZW1vLmpzIiwibWFwcy92ZWN0b3IubWFwLmpzIiwicGFnZXMvcGFnZXMuanMiLCJ0YWJsZXMvYm9vdGdyaWQuanMiLCJ0YWJsZXMvZGF0YXRhYmxlLmpzIiwiY3VzdG9tLmpzIl0sIm5hbWVzIjpbImdsb2JhbCIsImZhY3RvcnkiLCJleHBvcnRzIiwibW9kdWxlIiwialF1ZXJ5IiwiJCIsIndpbmRvdyIsImFycmF5RnJvbSIsIm9iaiIsInNsaWNlIiwiY2FsbCIsImZpbHRlciIsImN0eCIsImZuIiwibWFwIiwibWF0Y2hlcyIsIml0ZW0iLCJzZWxlY3RvciIsIkVsZW1lbnQiLCJwcm90b3R5cGUiLCJtc01hdGNoZXNTZWxlY3RvciIsIkV2ZW50SGFuZGxlciIsImV2ZW50cyIsImJpbmQiLCJldmVudCIsImxpc3RlbmVyIiwidGFyZ2V0IiwidHlwZSIsInNwbGl0IiwiYWRkRXZlbnRMaXN0ZW5lciIsInVuYmluZCIsInJlbW92ZUV2ZW50TGlzdGVuZXIiLCJXcmFwIiwiX3NldHVwIiwiQ29uc3RydWN0b3IiLCJwYXJhbSIsImF0dHJzIiwiZWwiLCJpbml0IiwiY29uc3RydWN0b3IiLCJlbGVtIiwiX2NyZWF0ZSIsImF0dHIiLCJkb2N1bWVudCIsInF1ZXJ5U2VsZWN0b3JBbGwiLCJub2RlVHlwZSIsInJlYWR5Iiwic3RyIiwibm9kZU5hbWUiLCJzdWJzdHIiLCJpbmRleE9mIiwicmVwbGFjZSIsImNyZWF0ZUVsZW1lbnQiLCJlbGVtZW50cyIsImkiLCJsZW5ndGgiLCJfZmlyc3QiLCJjYiIsInJldCIsImYiLCJfY2xhc3NlcyIsIm1ldGhvZCIsImNsYXNzbmFtZSIsImNscyIsImZvckVhY2giLCJjbGFzc0xpc3QiLCJjb250YWlucyIsImVhY2giLCJfYWNjZXNzIiwia2V5IiwidmFsdWUiLCJrIiwidW5kZWZpbmVkIiwiYXJyIiwiZXh0ZW5kIiwibWV0aG9kcyIsIk9iamVjdCIsImtleXMiLCJtIiwiYXR0YWNoRXZlbnQiLCJyZWFkeVN0YXRlIiwiY3NzIiwiZ2V0U3R5bGUiLCJlIiwic3R5bGUiLCJnZXRDb21wdXRlZFN0eWxlIiwidmFsIiwidW5pdCIsImdldEF0dHJpYnV0ZSIsInNldEF0dHJpYnV0ZSIsInByb3AiLCJwb3NpdGlvbiIsImxlZnQiLCJvZmZzZXRMZWZ0IiwidG9wIiwib2Zmc2V0VG9wIiwic2Nyb2xsVG9wIiwib3V0ZXJIZWlnaHQiLCJpbmNsdWRlTWFyZ2luIiwibWFyZ2lucyIsInBhcnNlSW50IiwibWFyZ2luVG9wIiwibWFyZ2luQm90dG9tIiwib2Zmc2V0SGVpZ2h0IiwiaW5kZXgiLCJwYXJlbnROb2RlIiwiY2hpbGRyZW4iLCJjaGlsZHMiLCJjb25jYXQiLCJzaWJsaW5ncyIsInNpYnMiLCJjaGlsZCIsInBhcmVudCIsInBhciIsInBhcmVudHMiLCJwIiwicGFyZW50RWxlbWVudCIsInB1c2giLCJmaW5kIiwiZm91bmQiLCJmaXRlbSIsInJlcyIsImlzIiwiYXBwZW5kVG8iLCJhcHBlbmRDaGlsZCIsImFwcGVuZCIsImluc2VydEFmdGVyIiwicXVlcnlTZWxlY3RvciIsImluc2VydEJlZm9yZSIsIm5leHRTaWJsaW5nIiwiY2xvbmUiLCJjbG9uZXMiLCJjbG9uZU5vZGUiLCJyZW1vdmUiLCJkYXRhIiwicmVtb3ZlQ2hpbGQiLCJoYXNKU09OIiwiZGF0YUF0dHIiLCJ0b0xvd2VyQ2FzZSIsInRlc3QiLCJKU09OIiwicGFyc2UiLCJ0cmlnZ2VyIiwiY3JlYXRlRXZlbnQiLCJpbml0RXZlbnQiLCJkaXNwYXRjaEV2ZW50IiwiYmx1ciIsImZvY3VzIiwib24iLCJjYWxsYmFjayIsImV2Iiwib2ZmIiwidG9nZ2xlQ2xhc3MiLCJhZGRDbGFzcyIsInJlbW92ZUNsYXNzIiwiaGFzQ2xhc3MiLCJjb2xsYXBzZSIsImFjdGlvbiIsIiRpdGVtIiwiY3VycmVudFRhcmdldCIsInByZXZlbnREZWZhdWx0IiwidGFiUGFuZSIsImRkIiwiJGJvZHkiLCJTdGF0ZVRvZ2dsZXIiLCJyZXN0b3JlU3RhdGUiLCJpbml0S25vYiIsImtub2IiLCJrbm9iTG9hZGVyT3B0aW9uczEiLCJ3aWR0aCIsImRpc3BsYXlJbnB1dCIsImZnQ29sb3IiLCJBUFBfQ09MT1JTIiwia25vYkxvYWRlck9wdGlvbnMyIiwicmVhZE9ubHkiLCJrbm9iTG9hZGVyT3B0aW9uczMiLCJiZ0NvbG9yIiwiYW5nbGVPZmZzZXQiLCJhbmdsZUFyYyIsImtub2JMb2FkZXJPcHRpb25zNCIsImRpc3BsYXlQcmV2aW91cyIsInRoaWNrbmVzcyIsImxpbmVDYXAiLCJpbml0Q2hhcnRKUyIsIkNoYXJ0IiwickZhY3RvciIsIk1hdGgiLCJyb3VuZCIsInJhbmRvbSIsImxpbmVEYXRhIiwibGFiZWxzIiwiZGF0YXNldHMiLCJsYWJlbCIsImJhY2tncm91bmRDb2xvciIsImJvcmRlckNvbG9yIiwicG9pbnRCb3JkZXJDb2xvciIsImxpbmVPcHRpb25zIiwibGVnZW5kIiwiZGlzcGxheSIsImxpbmVjdHgiLCJnZXRFbGVtZW50QnlJZCIsImdldENvbnRleHQiLCJsaW5lQ2hhcnQiLCJvcHRpb25zIiwiYmFyRGF0YSIsImJhck9wdGlvbnMiLCJiYXJjdHgiLCJiYXJDaGFydCIsImRvdWdobnV0RGF0YSIsImhvdmVyQmFja2dyb3VuZENvbG9yIiwiZG91Z2hudXRPcHRpb25zIiwiZG91Z2hudXRjdHgiLCJkb3VnaG51dENoYXJ0IiwicGllRGF0YSIsInBpZU9wdGlvbnMiLCJwaWVjdHgiLCJwaWVDaGFydCIsInBvbGFyRGF0YSIsInBvbGFyT3B0aW9ucyIsInBvbGFyY3R4IiwicG9sYXJDaGFydCIsInJhZGFyRGF0YSIsInJhZGFyT3B0aW9ucyIsInJhZGFyY3R4IiwicmFkYXJDaGFydCIsImluaXRDaGFydGlzdHMiLCJDaGFydGlzdCIsImRhdGExIiwic2VyaWVzIiwib3B0aW9uczEiLCJoaWdoIiwibG93IiwiaGVpZ2h0IiwiYXhpc1giLCJsYWJlbEludGVycG9sYXRpb25GbmMiLCJCYXIiLCJzZXJpZXNCYXJEaXN0YW5jZSIsInJldmVyc2VEYXRhIiwiaG9yaXpvbnRhbEJhcnMiLCJheGlzWSIsIm9mZnNldCIsIkxpbmUiLCJmdWxsV2lkdGgiLCJjaGFydFBhZGRpbmciLCJyaWdodCIsImNoYXJ0MSIsInNob3dBcmVhIiwic2hvd1BvaW50IiwiZWxlbWVudCIsImFuaW1hdGUiLCJkIiwiYmVnaW4iLCJkdXIiLCJmcm9tIiwicGF0aCIsInNjYWxlIiwidHJhbnNsYXRlIiwiY2hhcnRSZWN0Iiwic3RyaW5naWZ5IiwidG8iLCJlYXNpbmciLCJTdmciLCJFYXNpbmciLCJlYXNlT3V0UXVpbnQiLCJjaGFydCIsInNlcSIsImRlbGF5cyIsImR1cmF0aW9ucyIsIm9wYWNpdHkiLCJheGlzIiwieSIsIngiLCJ4MSIsIngyIiwicG9zMUFuaW1hdGlvbiIsInVuaXRzIiwicG9zIiwicG9zMkFuaW1hdGlvbiIsImFuaW1hdGlvbnMiLCJfX2V4YW1wbGVBbmltYXRlVGltZW91dCIsImNsZWFyVGltZW91dCIsInNldFRpbWVvdXQiLCJ1cGRhdGUiLCJpbml0RWFzeVBpZUNoYXJ0IiwiZWFzeVBpZUNoYXJ0IiwiJGVsZW0iLCJwaWVPcHRpb25zMSIsImR1cmF0aW9uIiwiZW5hYmxlZCIsImJhckNvbG9yIiwidHJhY2tDb2xvciIsInNjYWxlQ29sb3IiLCJsaW5lV2lkdGgiLCJwaWVPcHRpb25zMiIsInBpZU9wdGlvbnMzIiwicGllT3B0aW9uczQiLCJpbml0RmxvdFNwbGluZSIsImRhdGF2MiIsImRhdGF2MyIsImxpbmVzIiwic2hvdyIsInBvaW50cyIsInJhZGl1cyIsInNwbGluZXMiLCJ0ZW5zaW9uIiwiZmlsbCIsImdyaWQiLCJib3JkZXJXaWR0aCIsImhvdmVyYWJsZSIsInRvb2x0aXAiLCJ0b29sdGlwT3B0cyIsImNvbnRlbnQiLCJ4YXhpcyIsInRpY2tDb2xvciIsIm1vZGUiLCJ5YXhpcyIsIm1pbiIsIm1heCIsInRpY2tGb3JtYXR0ZXIiLCJ2Iiwic2hhZG93U2l6ZSIsInBsb3QiLCJjaGFydHYyIiwiY2hhcnR2MyIsImluaXRGbG90QXJlYSIsImluaXRGbG90QmFyIiwiYmFycyIsImFsaWduIiwiYmFyV2lkdGgiLCJpbml0RmxvdEJhclN0YWNrZWQiLCJzdGFjayIsImluaXRGbG90RG9udXQiLCJwaWUiLCJpbm5lclJhZGl1cyIsImluaXRGbG90TGluZSIsImluaXRGbG90UGllIiwiZm9ybWF0dGVyIiwicGVyY2VudCIsImJhY2tncm91bmQiLCJjb2xvciIsImluaXRNb3JyaXMiLCJNb3JyaXMiLCJjaGFydGRhdGEiLCJhIiwiYiIsImRvbnV0ZGF0YSIsInhrZXkiLCJ5a2V5cyIsImxpbmVDb2xvcnMiLCJyZXNpemUiLCJEb251dCIsImNvbG9ycyIsInhMYWJlbE1hcmdpbiIsImJhckNvbG9ycyIsIkFyZWEiLCJSaWNrc2hhdyIsInNlcmllc0RhdGEiLCJGaXh0dXJlcyIsIlJhbmRvbURhdGEiLCJhZGREYXRhIiwic2VyaWVzMSIsIm5hbWUiLCJncmFwaDEiLCJHcmFwaCIsInJlbmRlcmVyIiwicmVuZGVyIiwiZ3JhcGgyIiwic3Ryb2tlIiwiZ3JhcGgzIiwiZ3JhcGg0IiwiaW5pdFNwYXJrbGluZSIsImluaXRTcGFya0xpbmUiLCIkZWxlbWVudCIsInZhbHVlcyIsImRpc2FibGVIaWRkZW5DaGVjayIsInNwYXJrbGluZSIsImluaXRCb290c3RyYXAiLCJwb3BvdmVyIiwiY29udGFpbmVyIiwic3RvcFByb3BhZ2F0aW9uIiwiaW5pdENhcmREaXNtaXNzIiwiaW5pdENhcmRDb2xsYXBzZSIsImluaXRDYXJkUmVmcmVzaCIsImdldENhcmRQYXJlbnQiLCJ0cmlnZ2VyRXZlbnQiLCJDdXN0b21FdmVudCIsImRldGFpbCIsImluaXRDdXN0b21FdmVudCIsImNhcmR0b29sU2VsZWN0b3IiLCJjYXJkTGlzdCIsIkNhcmREaXNtaXNzIiwiRVZFTlRfUkVNT1ZFIiwiRVZFTlRfUkVNT1ZFRCIsImNhcmRQYXJlbnQiLCJyZW1vdmluZyIsImNsaWNrSGFuZGxlciIsImNvbmZpcm0iLCJjYW5jZWwiLCJjbGFzc05hbWUiLCJpbml0aWFsU3RhdGUiLCJoYXNBdHRyaWJ1dGUiLCJDYXJkQ29sbGFwc2UiLCJzdGFydENvbGxhcHNlZCIsIkVWRU5UX1NIT1ciLCJFVkVOVF9ISURFIiwic3RhdGUiLCJ3cmFwcGVyIiwidG9nZ2xlQ29sbGFwc2UiLCJtYXhIZWlnaHQiLCJzY3JvbGxIZWlnaHQiLCJ1cGRhdGVJY29uIiwiZmlyc3RFbGVtZW50Q2hpbGQiLCJpbml0U3R5bGVzIiwidHJhbnNpdGlvbiIsIm92ZXJmbG93IiwiQ2FyZFJlZnJlc2giLCJFVkVOVF9SRUZSRVNIIiwiV0hJUkxfQ0xBU1MiLCJERUZBVUxUX1NQSU5ORVIiLCJzcGlubmVyIiwiZGF0YXNldCIsInJlZnJlc2giLCJjYXJkIiwic2hvd1NwaW5uZXIiLCJyZW1vdmVTcGlubmVyIiwiYWRkIiwicyIsIkFQUF9NRURJQVFVRVJZIiwiaW5pdFNjcmVlbkZ1bGwiLCJzY3JlZW5mdWxsIiwiJGRvYyIsIiRmc1RvZ2dsZXIiLCJ1YSIsIm5hdmlnYXRvciIsInVzZXJBZ2VudCIsIm1hdGNoIiwidG9nZ2xlIiwidG9nZ2xlRlNJY29uIiwiY29uc29sZSIsImxvZyIsInJhdyIsImZ1bGxzY3JlZW5jaGFuZ2UiLCJpc0Z1bGxzY3JlZW4iLCJpbml0TG9hZENTUyIsInVyaSIsImxpbmsiLCJjcmVhdGVMaW5rIiwiZXJyb3IiLCJsaW5rSWQiLCJvbGRMaW5rIiwiaW5pdFRyYW5zbGF0aW9uIiwicGF0aFByZWZpeCIsIlNUT1JBR0VLRVkiLCJzYXZlZExhbmd1YWdlIiwiU3RvcmFnZXMiLCJsb2NhbFN0b3JhZ2UiLCJnZXQiLCJpMThuZXh0IiwidXNlIiwiaTE4bmV4dFhIUkJhY2tlbmQiLCJmYWxsYmFja0xuZyIsImJhY2tlbmQiLCJsb2FkUGF0aCIsIm5zIiwiZGVmYXVsdE5TIiwiZGVidWciLCJlcnIiLCJ0IiwiYXBwbHlUcmFubGF0aW9ucyIsImF0dGFjaENoYW5nZUxpc3RlbmVyIiwibGlzdCIsImV4aXN0cyIsImlubmVySFRNTCIsInRhZ05hbWUiLCJsYW5nIiwiY2hhbmdlTGFuZ3VhZ2UiLCJzZXQiLCJhY3RpdmF0ZURyb3Bkb3duIiwicHJldmlvdXNFbGVtZW50U2libGluZyIsImluaXROYXZiYXJTZWFyY2giLCJuYXZTZWFyY2giLCJuYXZiYXJTZWFyY2hJbnB1dCIsIiRzZWFyY2hPcGVuIiwiJHNlYXJjaERpc21pc3MiLCJpbnB1dFNlbGVjdG9yIiwia2V5Q29kZSIsImRpc21pc3MiLCJuYXZiYXJGb3JtU2VsZWN0b3IiLCJuYXZiYXJGb3JtIiwiaXNPcGVuIiwiaW5pdE5vd1RpbWVyIiwibW9tZW50IiwiZm9ybWF0IiwidXBkYXRlVGltZSIsImR0IiwiRGF0ZSIsInRleHQiLCJzZXRJbnRlcnZhbCIsImluaXRSVEwiLCJtYWluY3NzIiwiYnNjc3MiLCJjaGVja2VkIiwiaW5pdFNpZGViYXIiLCIkaHRtbCIsIiRzaWRlYmFyIiwic2lkZWJhckNvbGxhcHNlIiwiY3VycmVudEl0ZW0iLCJ1c2VBc2lkZUhvdmVyIiwiZXZlbnROYW1lIiwiaXNUb3VjaCIsInN1Yk5hdiIsImlzU2lkZWJhckNvbGxhcHNlZCIsInRvZ2dsZU1lbnVJdGVtIiwic2lkZWJhckFkZEJhY2tkcm9wIiwic2lkZWJhckFueWNsaWNrQ2xvc2UiLCIkdGFyZ2V0IiwiJGJhY2tkcm9wIiwicmVtb3ZlRmxvYXRpbmdOYXYiLCJ0b2dnbGVUb3VjaEl0ZW0iLCIkbGlzdEl0ZW0iLCJ1bCIsIiRhc2lkZSIsIiRhc2lkZUlubmVyIiwibWFyIiwiaXRlbVRvcCIsInZ3SGVpZ2h0IiwiYm9keSIsImNsaWVudEhlaWdodCIsImlzRml4ZWQiLCJib3R0b20iLCJpc1NpZGViYXJUb2dnbGVkIiwiaXNNb2JpbGUiLCJjbGllbnRXaWR0aCIsInRhYmxldCIsImluaXRTbGltc1Nyb2xsIiwic2xpbVNjcm9sbCIsImRlZmF1bHRIZWlnaHQiLCJpbml0VGFibGVDaGVja0FsbCIsIiR0aGlzIiwiY2hlY2tib3giLCJ0YWJsZSIsImluaXRUb2dnbGVTdGF0ZSIsIm5vUGVyc2lzdCIsInJlbW92ZVN0YXRlIiwiYWRkU3RhdGUiLCJFdmVudCIsInJlc2l6ZUV2ZW50IiwiaW5pdFVJRXZlbnQiLCJTVE9SQUdFX0tFWV9OQU1FIiwiQXJyYXkiLCJzcGxpY2UiLCJqb2luIiwiaW5pdFRyaWdnZXJSZXNpemUiLCJldnQiLCJpbml0Q2FyZERlbW8iLCJpbml0TmVzdGFibGUiLCJuZXN0YWJsZSIsInVwZGF0ZU91dHB1dCIsIm91dHB1dCIsImdyb3VwIiwiaW5pdE5vdGlmeSIsIlNlbGVjdG9yIiwiYXV0b2xvYWRTZWxlY3RvciIsImRvYyIsIm9ubG9hZCIsIm5vdGlmeU5vdyIsIm1lc3NhZ2UiLCJub3RpZnkiLCJjb250YWluZXJzIiwibWVzc2FnZXMiLCJhcmd1bWVudHMiLCJzdGF0dXMiLCJNZXNzYWdlIiwiY2xvc2VBbGwiLCJpbnN0YW50bHkiLCJpZCIsImNsb3NlIiwiZGVmYXVsdHMiLCJ1dWlkIiwiZ2V0VGltZSIsImNlaWwiLCJjdXJyZW50c3RhdHVzIiwidGltb3V0IiwicHJlcGVuZCIsIm1hcmdpbmJvdHRvbSIsInRpbWVvdXQiLCJjbG9zZWZuIiwiaG92ZXIiLCJmaW5hbGl6ZSIsImhpZGUiLCJodG1sIiwiaW5pdFBvcnRsZXRzIiwic29ydGFibGUiLCJjb25uZWN0V2l0aCIsIml0ZW1zIiwiaGFuZGxlIiwicGxhY2Vob2xkZXIiLCJmb3JjZVBsYWNlaG9sZGVyU2l6ZSIsImlmcmFtZUZpeCIsInRvbGVyYW5jZSIsImhlbHBlciIsInJldmVydCIsImZvcmNlSGVscGVyU2l6ZSIsInNhdmVQb3J0bGV0T3JkZXIiLCJjcmVhdGUiLCJsb2FkUG9ydGxldE9yZGVyIiwidWkiLCJwb3JsZXRJZCIsImNhcmRzIiwicG9ydGxldCIsInJlc2V0UG9ybGV0cyIsImxvY2F0aW9uIiwicmVsb2FkIiwiaW5pdFNvcnRhYmxlIiwiaW5pdFN3ZWV0QWxlcnQiLCJzd2FsIiwidGl0bGUiLCJpY29uIiwiYnV0dG9ucyIsInZpc2libGUiLCJjbG9zZU1vZGFsIiwidGhlbiIsImlzQ29uZmlybSIsIkZ1bGxDYWxlbmRhciIsImluaXRFeHRlcm5hbEV2ZW50cyIsImluaXRGdWxsQ2FsZW5kYXIiLCJDYWxlbmRhciIsIkRyYWdnYWJsZSIsIkZ1bGxDYWxlbmRhckludGVyYWN0aW9uIiwiY29udGFpbmVyRWwiLCJpdGVtU2VsZWN0b3IiLCJldmVudERhdGEiLCJldmVudEVsIiwiaW5uZXJUZXh0IiwidHJpbSIsImNhbGVuZGFyRWwiLCJjYWxlbmRhciIsImNyZWF0ZURlbW9FdmVudHMiLCJwbHVnaW5zIiwidGhlbWVTeXN0ZW0iLCJoZWFkZXIiLCJjZW50ZXIiLCJlZGl0YWJsZSIsImRyb3BwYWJsZSIsImV2ZW50UmVjZWl2ZSIsImluZm8iLCJzdHlsZXMiLCJkcmFnZ2VkRWwiLCJzZXRQcm9wIiwiY29sb3JTZWxlY3RvckNvbnRhaW5lciIsImFkZEV2ZW50QnV0dG9uIiwiZXZlbnROYW1lSW5wdXQiLCJjb2xvclNlbGVjdG9ycyIsImN1cnJlbnRTZWxlY3RvciIsInNlbCIsInNlbGVjdENvbG9yU2VsZWN0b3IiLCJhZGROZXdFeHRlcm5hbEV2ZW50IiwidW5zZWxlY3RBbGxDb2xvclNlbGVjdG9yIiwiZmlyc3RDaGlsZCIsImJhc2VFbGVtZW50IiwiZGF0ZSIsImdldERhdGUiLCJnZXRNb250aCIsImdldEZ1bGxZZWFyIiwic3RhcnQiLCJlbmQiLCJhbGxEYXkiLCJ1cmwiLCJpbml0V29yZENsb3VkIiwialFDbG91ZCIsIndvcmRfYXJyYXkiLCJ3ZWlnaHQiLCJzdGVwcyIsImluaXRTZWFyY2giLCJzbGlkZXIiLCJjaG9zZW4iLCJkYXRlcGlja2VyIiwib3JpZW50YXRpb24iLCJpY29ucyIsInRpbWUiLCJ1cCIsImRvd24iLCJwcmV2aW91cyIsIm5leHQiLCJ0b2RheSIsImNsZWFyIiwiaW5pdENvbG9yUGlja2VyIiwiY29sb3JwaWNrZXIiLCJpbml0Rm9ybXNEZW1vIiwiaW5wdXRtYXNrIiwiZmlsZXN0eWxlIiwid3lzaXd5ZyIsImluaXRJbWFnZUNyb3BwZXIiLCJjcm9wcGVyIiwiJGltYWdlIiwiJGRhdGFYIiwiJGRhdGFZIiwiJGRhdGFIZWlnaHQiLCIkZGF0YVdpZHRoIiwiJGRhdGFSb3RhdGUiLCJhc3BlY3RSYXRpbyIsInByZXZpZXciLCJjcm9wIiwicm90YXRlIiwiZHJhZ1R5cGUiLCJyZXN1bHQiLCJvcHRpb24iLCJtb2RhbCIsImlzUGxhaW5PYmplY3QiLCJ3aGljaCIsIiRpbnB1dEltYWdlIiwiVVJMIiwid2Via2l0VVJMIiwiYmxvYlVSTCIsImNoYW5nZSIsImZpbGVzIiwiZmlsZSIsImNyZWF0ZU9iamVjdFVSTCIsIm9uZSIsInJldm9rZU9iamVjdFVSTCIsImFsZXJ0IiwiaW5pdFNlbGVjdDIiLCJzZWxlY3QyIiwidGhlbWUiLCJhbGxvd0NsZWFyIiwiRHJvcHpvbmUiLCJhdXRvRGlzY292ZXIiLCJpbml0RHJvcHpvbmUiLCJkcm9wem9uZU9wdGlvbnMiLCJhdXRvUHJvY2Vzc1F1ZXVlIiwidXBsb2FkTXVsdGlwbGUiLCJwYXJhbGxlbFVwbG9hZHMiLCJtYXhGaWxlcyIsImRpY3REZWZhdWx0TWVzc2FnZSIsInBhcmFtTmFtZSIsIm1heEZpbGVzaXplIiwiYWRkUmVtb3ZlTGlua3MiLCJhY2NlcHQiLCJkb25lIiwiZHpIYW5kbGVyIiwicHJvY2Vzc1F1ZXVlIiwiZHJvcHpvbmVBcmVhIiwiaW5pdFdpemFyZCIsInZhbGlkYXRlIiwiZm9ybSIsImVycm9yUGxhY2VtZW50IiwiYmVmb3JlIiwicnVsZXMiLCJlcXVhbFRvIiwiaGVhZGVyVGFnIiwiYm9keVRhZyIsInRyYW5zaXRpb25FZmZlY3QiLCJvblN0ZXBDaGFuZ2luZyIsImN1cnJlbnRJbmRleCIsIm5ld0luZGV4Iiwic2V0dGluZ3MiLCJpZ25vcmUiLCJ2YWxpZCIsIm9uRmluaXNoaW5nIiwib25GaW5pc2hlZCIsInN1Ym1pdCIsInN0ZXBzT3JpZW50YXRpb24iLCJpbml0WEVkaXRhYmxlIiwiZWRpdGFibGVmb3JtIiwiY2xpY2siLCJwayIsInNvdXJjZSIsInNvdXJjZURhdGEiLCJncmVwIiwibyIsImVtcHR5Iiwic2hvd2J1dHRvbnMiLCJwbGFjZW1lbnQiLCJjb21ib2RhdGUiLCJmaXJzdEl0ZW0iLCJyZWFzb24iLCIkbmV4dCIsImNsb3Nlc3QiLCJpbml0R29vZ2xlTWFwcyIsIk1hcFN0eWxlcyIsImZlYXR1cmVUeXBlIiwic3R5bGVycyIsInZpc2liaWxpdHkiLCJlbGVtZW50VHlwZSIsImxpZ2h0bmVzcyIsImdNYXAiLCJtYXBTZWxlY3RvciIsImdNYXBSZWZzIiwiYWRkcmVzc2VzIiwidGl0bGVzIiwiem9vbSIsIm1hcHR5cGUiLCJtYXJrZXJzIiwiYWRkcmVzcyIsInBvcHVwIiwiY29udHJvbHMiLCJwYW5Db250cm9sIiwiem9vbUNvbnRyb2wiLCJtYXBUeXBlQ29udHJvbCIsInNjYWxlQ29udHJvbCIsInN0cmVldFZpZXdDb250cm9sIiwib3ZlcnZpZXdNYXBDb250cm9sIiwic2Nyb2xsd2hlZWwiLCJyZWYiLCJzZXRPcHRpb25zIiwiaW5pdFZlY3Rvck1hcCIsIm1hcmtlcnNEYXRhIiwibGF0TG5nIiwiVmVjdG9yTWFwIiwiZGVmYXVsdENvbG9ycyIsIm1hcmtlckNvbG9yIiwic2NhbGVDb2xvcnMiLCJyZWdpb25GaWxsIiwibWFwSGVpZ2h0IiwibWFwTmFtZSIsIm9wdHMiLCJ2ZWN0b3JNYXAiLCJ6b29tTWluIiwiem9vbU1heCIsInpvb21PblNjcm9sbCIsInJlZ2lvblN0eWxlIiwiaW5pdGlhbCIsInNlbGVjdGVkIiwic2VsZWN0ZWRIb3ZlciIsImZvY3VzT24iLCJtYXJrZXJTdHlsZSIsIm9uUmVnaW9uTGFiZWxTaG93IiwiY29kZSIsInJlZ2lvbnMiLCJub3JtYWxpemVGdW5jdGlvbiIsImluaXRQYXJzbGV5Rm9yUGFnZXMiLCJwYXJzbGV5T3B0aW9ucyIsImVycm9yQ2xhc3MiLCJzdWNjZXNzQ2xhc3MiLCJjbGFzc0hhbmRsZXIiLCJQYXJzbGV5RmllbGQiLCJlcnJvcnNDb250YWluZXIiLCJlcnJvcnNXcmFwcGVyIiwiZXJyb3JUZW1wbGF0ZSIsImxvZ2luRm9ybSIsInBhcnNsZXkiLCJyZWdpc3RlckZvcm0iLCJpbml0Qm9vdGdyaWQiLCJib290Z3JpZCIsInRlbXBsYXRlcyIsImFjdGlvbkJ1dHRvbiIsImFjdGlvbkRyb3BEb3duIiwiYWN0aW9uRHJvcERvd25JdGVtIiwiYWN0aW9uRHJvcERvd25DaGVja2JveEl0ZW0iLCJwYWdpbmF0aW9uSXRlbSIsInNlbGVjdGlvbiIsIm11bHRpU2VsZWN0Iiwicm93U2VsZWN0Iiwia2VlcFNlbGVjdGlvbiIsInNlbGVjdCIsImZvcm1hdHRlcnMiLCJjb21tYW5kcyIsImNvbHVtbiIsInJvdyIsImluaXREYXRhdGFibGVzIiwiRGF0YVRhYmxlIiwicmVzcG9uc2l2ZSIsIm9MYW5ndWFnZSIsInNTZWFyY2giLCJzTGVuZ3RoTWVudSIsInplcm9SZWNvcmRzIiwiaW5mb0VtcHR5IiwiaW5mb0ZpbHRlcmVkIiwib1BhZ2luYXRlIiwic05leHQiLCJzUHJldmlvdXMiLCJkb20iLCJpbml0Q3VzdG9tIl0sIm1hcHBpbmdzIjoiOzs7O0FBQUE7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFFQSxXQUFBQSxNQUFBLEVBQUFDLE9BQUEsRUFBQTtBQUNBLE1BQUEsUUFBQUMsT0FBQSx5Q0FBQUEsT0FBQSxPQUFBLFFBQUEsRUFBQTtBQUFBO0FBQ0FDLElBQUFBLE1BQUEsQ0FBQUQsT0FBQSxHQUFBRCxPQUFBLEVBQUE7QUFDQSxHQUZBLE1BRUE7QUFBQTtBQUNBLFFBQUEsT0FBQUQsTUFBQSxDQUFBSSxNQUFBLEtBQUEsV0FBQSxFQUNBSixNQUFBLENBQUFLLENBQUEsR0FBQUosT0FBQSxFQUFBO0FBQ0E7QUFDQSxDQVBBLEVBT0FLLE1BUEEsRUFPQSxZQUFBO0FBRUE7QUFDQSxXQUFBQyxTQUFBLENBQUFDLEdBQUEsRUFBQTtBQUNBLFdBQUEsWUFBQUEsR0FBQSxJQUFBQSxHQUFBLEtBQUFGLE1BQUEsR0FBQSxHQUFBRyxLQUFBLENBQUFDLElBQUEsQ0FBQUYsR0FBQSxDQUFBLEdBQUEsQ0FBQUEsR0FBQSxDQUFBO0FBQ0E7O0FBRUEsV0FBQUcsT0FBQSxDQUFBQyxHQUFBLEVBQUFDLEVBQUEsRUFBQTtBQUNBLFdBQUEsR0FBQUYsTUFBQSxDQUFBRCxJQUFBLENBQUFFLEdBQUEsRUFBQUMsRUFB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TUFBQSxFQUFBbEMsUUFBQSxDQUFBbUMsR0FBQSxDQUFBQyxNQUFBLENBQUFDO0FBTEE7QUFEQSxTQUFBO0FBU0E7QUFDQSxLQVpBLEVBaEZBLENBK0ZBO0FBQ0E7O0FBR0EsUUFBQUMsS0FBQSxHQUFBLElBQUF0QyxRQUFBLENBQUFlLElBQUEsQ0FBQSxXQUFBLEVBQUE7QUFDQW5ELE1BQUFBLE1BQUEsRUFBQSxDQUFBLEdBQUEsRUFBQSxHQUFBLEVBQUEsR0FBQSxFQUFBLEdBQUEsRUFBQSxHQUFBLEVBQUEsR0FBQSxFQUFBLEdBQUEsRUFBQSxHQUFBLEVBQUEsR0FBQSxFQUFBLElBQUEsRUFBQSxJQUFBLEVBQUEsSUFBQSxDQURBO0FBRUFzQyxNQUFBQSxNQUFBLEVBQUEsQ0FDQSxDQUFBLEVBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxDQURBLEVBRUEsQ0FBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsQ0FGQSxFQUdBLENBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLENBSEEsRUFJQSxDQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxFQUFBLENBQUEsRUFBQSxDQUFBLEVBQUEsQ0FBQSxDQUpBO0FBRkEsS0FBQSxFQVFBO0FBQ0FHLE1BQUFBLEdBQUEsRUFBQSxDQURBO0FBRUFDLE1BQUFBLE1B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QSxFQUVBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FGQSxFQUdBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FIQSxFQUlBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FKQSxFQUtBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FMQSxFQU1BLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FOQSxFQU9BLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FQQTtBQUhBLEtBQUEsRUFZQTtBQUNBLGVBQUEsV0FEQTtBQUVBLGVBQUEsU0FGQTtBQUdBLGNBQUEsQ0FDQSxDQUFBLEtBQUEsRUFBQSxFQUFBLENBREEsRUFFQSxDQUFBLEtBQUEsRUFBQSxFQUFBLENBRkEsRUFHQSxDQUFBLEtBQUEsRUFBQSxFQUFBLENBSEEsRUFJQSxDQUFBLEtBQUEsRUFBQSxFQUFBLENBSkEsRUFLQSxDQUFBLEtBQUEsRUFBQSxFQUFBLENBTEEsRUFNQSxDQUFBLEtBQUEsRUFBQSxFQUFBLENBTkEsRUFPQSxDQUFBLEtBQUEsRUFBQSxFQUFBLENBUEE7QUFIQSxLQVpBLENBQUE7QUEwQkEsUUFBQW1LLE1BQUEsR0FBQSxDQUFBO0FBQ0EsZUFBQSxPQURBO0FBRUEsZUFBQSxTQUZBO0FBR0EsY0FBQSxDQUNBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FEQSxFQUVBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FGQSxFQUdBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FIQSxFQUlBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FKQSxFQUtBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FMQSxFQU1BLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FOQSxFQU9BLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FQQSxFQVFBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FSQSxFQVNBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FUQSxFQVVBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FWQSxFQVdBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FYQSxFQVlBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FaQTtBQUhBLEtBQUEsRUFpQkE7QUFDQSxlQUFBLFNBREE7QUFFQSxlQUFBLFNBRkE7QUFHQSxjQUFBLENBQ0EsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQURBLEVBRUEsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQUZBLEVBR0EsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQUhBLEVBSUEsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQUpBLEVBS0EsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQUxBLEVBTUEsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQU5BLEVBT0EsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQVBBLEVBUUEsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQVJBLEVBU0EsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQVRBLEVBVUEsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQVZBLEVBV0EsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQVhBLEVBWUEsQ0FBQSxLQUFBLEVBQUEsRUFBQSxDQVpBO0FBSEEsS0FqQkEsQ0FBQTtBQW9DQSxRQUFBQyxNQUFBLEdBQUEsQ0FBQTtBQUNBLGVBQUEsTUFEQTtBQUVBLGVBQUEsU0FGQTtBQUdBLGNBQUEsQ0FDQSxDQUFBLEdBQUEsRUFBQSxFQUFBLENBREEsRUFFQSxDQUFBLEdBQUEsRUFBQSxFQUFBLENBRkEsRUFHQSxDQUFBLEdBQUEsRUFBQSxFQUFBLENBSEEsRUFJQSxDQUFBLEdBQUEsRUFBQSxFQUFBLENBSkEsRUFLQSxDQUFBLEdBQUEsRUFBQSxFQUFBLENBTEEsRUFNQSxDQUFBLEdBQUEsRUFBQSxFQUFBLENBTkEsRUFPQSxDQUFBLEdBQUEsRUFBQSxHQUFBLENBUEEsRUFRQSxDQUFBLEdBQUEsRUFBQSxFQUFBLENBUkEsRUFTQSxDQUFBLEdBQUEsRUFBQSxFQUFBLENBVEEsRUFVQSxDQUFBLElBQUEsRUFBQSxFQUFBLENBVkEsRUFXQSxDQUFBLElBQUEsRUFBQSxFQUFBLENBWEEsRUFZQSxDQUFBLElBQUEsRUFBQSxFQUFBLENBWkEsRUFhQSxDQUFBLElBQUEsRUFBQSxFQUFBLENBYkEsRUFjQSxDQUFBLElBQUEsRUFBQSxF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QURBO0FBRUEsZUFBQSxTQUZBO0FBR0EsY0FBQSxDQUNBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FEQSxFQUVBLENBQUEsS0FBQSxFQUFBLEdBQUEsQ0FGQSxFQUdBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FIQSxFQUlBLENBQUEsS0FBQSxFQUFBLEdBQUEsQ0FKQSxFQUtBLENBQUEsS0FBQSxFQUFBLEdBQUEsQ0FMQSxFQU1BLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FOQSxFQU9BLENBQUEsS0FBQSxFQUFBLEdBQUEsQ0FQQSxFQVFBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FSQSxFQVNBLENBQUEsS0FBQSxFQUFBLEdBQUEsQ0FUQSxFQVVBLENBQUEsS0FBQSxFQUFBLEdBQUEsQ0FWQSxFQVdBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FYQSxFQVlBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FaQTtBQUhBLEtBakJBLEVBa0NBO0FBQ0EsZUFBQSxJQURBO0FBRUEsZUFBQSxTQUZBO0FBR0EsY0FBQSxDQUNBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FEQSxFQUVBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FGQSxFQUdBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FIQSxFQUlBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FKQSxFQUtBLENBQUEsS0FBQSxFQUFBLENBQUEsQ0FMQSxFQU1BLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FOQSxFQU9BLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FQQSxFQVFBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FSQSxFQVNBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FUQSxFQVVBLENBQUEsS0FBQSxFQUFBLENBQUEsQ0FWQSxFQVdBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FYQSxFQVlBLENBQUEsS0FBQSxFQUFBLEVBQUEsQ0FaQTtBQUhBLEtBbENBLENBQUE7QUFxREEsUUFBQW1LLE1BQUEsR0FBQSxDQUFBO0FBQ0EsZUFBQSxTQURBO0FBRUEsZUFBQSxTQUZBO0FBR0EsY0FBQSxDQUNBLENBQUEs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QUFBLENBQUEsRUFBQTtBQUFBLFNBQUEsRUFBQTtBQUFBQyxVQUFBQSxDQUFBLEVBQUEsQ0FBQTtBQUFBRCxVQUFBQSxDQUFBLEVBQUE7QUFBQSxTQUFBLEVBQUE7QUFBQUMsVUFBQUEsQ0FBQSxFQUFBLENBQUE7QUFBQUQsVUFBQUEsQ0FBQSxFQUFBO0FBQUEsU0FBQSxFQUFBO0FBQUFDLFVBQUFBLENBQUEsRUFBQSxDQUFBO0FBQUFELFVBQUFBLENBQUEsRUFBQTtBQUFBLFNBQUEsQ0FEQTtBQUVBcUUsUUFBQUEsS0FBQSxFQUFBO0FBRkEsT0FIQTtBQUhBLEtBQUEsQ0FBQTtBQVdBNkIsSUFBQUEsTUFBQSxDQUFBSCxNQUFBLEdBdkVBLENBMEVBO0FBQ0E7O0FBR0EsUUFBQUksTUFBQSxHQUFBLElBQUFkLFFBQUEsQ0FBQVEsS0FBQSxDQUFBO0FBQ0FuSCxNQUFBQSxPQUFBLEVBQUE3TSxRQUFBLENBQUFvRixhQUFBLENBQUEsWUFBQSxDQURBO0FBRUE2TyxNQUFBQSxRQUFBLEVBQUEsS0FGQTtBQUdBeEksTUFBQUEsTUFBQSxFQUFBLENBQUE7QUFDQTlGLFFBQUFBLElBQUEsRUFBQSxDQUFBO0FBQUF5SSxVQUFBQSxDQUFBLEVBQUEsQ0FBQTtBQUFBRCxVQUFBQSxDQUFBLEVBQUE7QUFBQSxTQUFBLEVBQUE7QUFBQUMsVUFBQUEsQ0FBQSxFQUFBLENBQUE7QUFBQUQsVUFBQUEsQ0FBQSxFQUFBO0FBQUEsU0FBQSxFQUFBO0FBQUFDLFVBQUFBLENBQUEsRUFBQSxDQUFBO0FBQUFELFVBQUFBLENBQUEsRUFBQTtBQUFBLFNBQUEsRUFBQTtBQUFBQyxVQUFBQSxDQUFBLEVBQUEsQ0FBQTtBQUFBRCxVQUFBQSxDQUFBLEVBQUE7QUFBQSxTQUFBLEVBQUE7QUFBQUMsVUFBQUEsQ0FBQSxFQUFBLENBQUE7QUFBQUQsVUFBQUEsQ0FBQSxFQUFBO0FBQUEsU0FBQSxDQURBO0FBRUFxRSxRQUFBQSxLQUFBLEVBQUE7QUFGQSxPQUFBLEVBR0E7QUFDQTdNLFFBQUFBLElBQUEsRUFBQSxDQUFBO0FBQUF5SSxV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QSxlQUFBO0FBQUFHLElBQUFBLFdBQUEsRUFBQSxVQUFBO0FBQUFGLElBQUFBLE9BQUEsRUFBQSxDQUFBO0FBQUExYixNQUFBQSxLQUFBLEVBQUE7QUFBQSxLQUFBO0FBQUEsR0FBQSxFQUFBO0FBQUF5YixJQUFBQSxXQUFBLEVBQUEsWUFBQTtBQUFBRyxJQUFBQSxXQUFBLEVBQUEsVUFBQTtBQUFBRixJQUFBQSxPQUFBLEVBQUEsQ0FBQTtBQUFBMWIsTUFBQUEsS0FBQSxFQUFBO0FBQUEsS0FBQTtBQUFBLEdBQUEsRUFBQTtBQUFBeWIsSUFBQUEsV0FBQSxFQUFBLFNBQUE7QUFBQUcsSUFBQUEsV0FBQSxFQUFBLFVBQUE7QUFBQUYsSUFBQUEsT0FBQSxFQUFBLENBQUE7QUFBQTFiLE1BQUFBLEtBQUEsRUFBQTtBQUFBLEtBQUE7QUFBQSxHQUFBLEVBQUE7QUFBQXliLElBQUFBLFdBQUEsRUFBQSxLQUFBO0FBQUFHLElBQUFBLFdBQUEsRUFBQSxVQUFBO0FBQUFGLElBQUFBLE9BQUEsRUFBQSxDQUFBO0FBQUExYixNQUFBQSxLQUFBLEVBQUE7QUFBQSxLQUFBO0FBQUEsR0FBQSxFQUFBO0FBQUF5YixJQUFBQSxXQUFBLEVBQUEsZ0JBQUE7QUFBQUMsSUFBQUEsT0FBQSxFQUFBLENBQUE7QUFBQUMsTUFBQUEsVUFBQSxFQUFBO0FBQUEsS0FBQSxFQUFBO0FBQUFFLE1BQUFBLFNBQUEsRUFBQTtBQUFBLEtBQUE7QUFBQSxHQUFBLEVBQUE7QUFBQUosSUFBQUEsV0FBQSxFQUFBLFVBQUE7QUFBQUcsSUFBQUEsV0FBQSxFQUFBLFFBQUE7QUFBQUYsSUFBQUEsT0FBQSxFQUFBLENBQUE7QUFBQUMsTUFBQUEsVUFBQSxFQUFBO0FBQUEsS0FBQSxFQUFBO0FBQUFFLE1BQUFBLFNBQUEsRUFBQTtBQUFBLEtBQUE7QUFBQSxHQUFBLEVBQUE7QUFBQUosSUFBQUEsV0FBQSxFQUFBLE1BQUE7QUFBQUMsSUFBQUEsT0FBQSxFQUFBLENBQUE7QUFBQTFiLE1BQUFBLEtBQUEsRUFBQSxTQUFBO0FBQUE2YixNQUFBQSxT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QUFBLG1CQUFBLENBQUE7QUFFQSxRQUFBK1YsVUFBQSxHQUFBO0FBQ0EsWUFBQSxLQURBO0FBQ0E7QUFDQSxZQUFBLElBRkE7QUFFQTtBQUNBLFlBQUEsSUFIQTtBQUdBO0FBQ0EsWUFBQSxJQUpBO0FBSUE7QUFDQSxZQUFBLElBTEE7QUFLQTtBQUNBLFlBQUEsSUFOQTtBQU1BO0FBQ0EsWUFBQSxJQVBBO0FBT0E7QUFDQSxZQUFBLElBUkE7QUFRQTtBQUNBLFlBQUEsSUFUQTtBQVNBO0FBQ0EsWUFBQSxHQVZBO0FBVUE7QUFDQSxZQUFBLEdBWEEsQ0FXQTs7QUFYQSxLQUFBO0FBY0EsUUFBQWtjLFdBQUEsR0FBQSxDQUNBO0FBQUFDLE1BQUFBLE1BQUEsRUFBQSxDQUFBLEtBQUEsRUFBQSxLQUFBLENBQUE7QUFBQTliLE1BQUFBLElBQUEsRUFBQTtBQUFBLEtBREEsRUFFQTtBQUFBOGIsTUFBQUEsTUFBQSxFQUFBLENBQUEsS0FBQSxFQUFBLElBQUEsQ0FBQTtBQUFBOWIsTUFBQUEsSUFBQSxFQUFBO0FBQUEsS0FGQSxFQUdBO0FBQUE4YixNQUFBQSxNQUFBLEVBQUEsQ0FBQSxDQUFBLElBQUEsRUFBQSxNQUFBLENBQUE7QUFBQTliLE1BQUFBLElBQUEsRUFBQTtBQUFBLEtBSEEsRUFJQTtBQUFBOGIsTUFBQUEsTUFBQSxFQUFBLENBQUEsQ0FBQSxJQUFBLEVBQUEsTUFBQSxDQUFBO0FBQUE5YixNQUFBQSxJQUFBLEVBQUE7QUFBQSxLQUpBLEVBS0E7QUFBQThiLE1BQUFBLE1BQUEsRUFBQSxDQUFBLElBQUEsRUFBQSxNQUFBLENBQUE7QUFBQTliLE1BQUFBLElBQUEsRUFBQTtBQUFBLEtBTEEsRUFNQTtBQUFBOGIsTUFBQUEsTUFBQSxFQUFBLENBQUEsSUFBQSxFQUFBLENBQUEsS0FBQSxDQUFBO0FBQUE5YixNQUFBQSxJQUFBLEVBQUE7QUFBQSxLQU5BLEVBT0E7QUFBQThiLE1BQUFBLE1BQUEsRUFBQSxDQUFBLEdBQUEsRUFBQSxLQUFBLENBQUE7QUFBQTliLE1BQUFBLElBQUEsRUFBQTtBQUFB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QTtBQUNBLGtCQUFBLElBRkE7QUFFQTtBQUNBLGNBQUEsSUFIQTtBQUdBO0FBQ0FDLE1BQUFBLFVBQUEsRUFBQSxJQUpBO0FBS0E7QUFDQTtBQUNBQyxNQUFBQSxTQUFBLEVBQUE7QUFDQUMsUUFBQUEsT0FBQSxFQUFBLHFCQURBO0FBRUFDLFFBQUFBLFdBQUEsRUFBQSx5QkFGQTtBQUdBM04sUUFBQUEsSUFBQSxFQUFBLGdDQUhBO0FBSUE0TixRQUFBQSxXQUFBLEVBQUEsdUJBSkE7QUFLQUMsUUFBQUEsU0FBQSxFQUFBLHNCQUxBO0FBTUFDLFFBQUFBLFlBQUEsRUFBQSxxQ0FOQTtBQU9BQyxRQUFBQSxTQUFBLEVBQUE7QUFDQUMsVUFBQUEsS0FBQSxFQUFBLHFDQURBO0FBRUFDLFVBQUFBLFNBQUEsRUFBQTtBQUZBO0FBUEEsT0FQQTtBQW1CQTtBQUNBenhCLE1BQUFBLElBQUEsRUFBQTtBQXBCQSxLQUFBO0FBdUJBO0FBRUEsQ0ExRkEsSSxDQ0hBO0FBQ0E7OztBQUVBLENBQUEsWUFBQTtBQUNBOztBQUVBeEUsRUFBQUEsQ0FBQSxDQUFBbTJCLFVBQUEsQ0FBQTs7QUFFQSxXQUFBQSxVQUFBLEdBQUEsQ0FFQTtBQUVBO0FBRUEsQ0FYQSIsImZpbGUiOiJhcHAuanMiLCJzb3VyY2VzQ29udGVudCI6WyIvKipcclxuICogVGhpcyBsaWJyYXJ5IHdhcyBjcmVhdGVkIHRvIGVtdWxhdGUgc29tZSBqUXVlcnkgZmVhdHVyZXNcclxuICogdXNlZCBpbiB0aGlzIHRlbXBsYXRlIG9ubHkgd2l0aCBKYXZhc2NyaXB0IGFuZCBET01cclxuICogbWFuaXB1bGF0aW9uIGZ1bmN0aW9ucyAoSUUxMCspLlxyXG4gKiBBbGwgbWV0aG9kcyB3ZXJlIGRlc2lnbmVkIGZvciBhbiBhZGVxdWF0ZSBhbmQgc3BlY2lmaWMgdXNlXHJcbiAqIGFuZCBkb24ndCBwZXJmb3JtIGEgZGVlcCB2YWxpZGF0aW9uIG9uIHRoZSBhcmd1bWVudHMgcHJvdmlkZWQuXHJcbiAqXHJcbiAqIElNUE9SVEFOVDpcclxuICogPT09PT09PT09PVxyXG4gKiBJdCdzIHN1Z2dlc3RlZCBOT1QgdG8gdXNlIHRoaXMgbGlicmFyeSBleHRlbnNpdmVseSB1bmxlc3MgeW91XHJcbiAqIHVuZGVyc3RhbmQgd2hhdCBlYWNoIG1ldGhvZCBkb2VzLiBJbnN0ZWFkLCB1c2Ugb25seSBKUyBvclxyXG4gKiB5b3UgbWlnaHQgZXZlbiBuZWVkIGpRdWVyeS5cclxuICovXHJcblxyXG4oZnVuY3Rpb24oZ2xvYmFsLCBmYWN0b3J5KSB7XHJcbiAgICBpZiAodHlwZW9mIGV4cG9ydHMgPT09ICdvYmplY3QnKSB7IC8vIENvbW1vbkpTLWxpa2VcclxuICAgICAgICBtb2R1bGUuZXhwb3J0cyA9IGZhY3RvcnkoKTtcclxuICAgIH0gZWxzZSB7IC8vIEJyb3dzZXJcclxuICAgICAgICBpZiAodHlwZW9mIGdsb2JhbC5qUXVlcnkgPT09ICd1bmRlZmluZWQnKVxyXG4gICAgICAgICAgICBnbG9iYWwuJCA9IGZhY3RvcnkoKTtcclxuICAgIH1cclxufSh3aW5kb3csIGZ1bmN0aW9uKCkge1xyXG5cclxuICAgIC8vIEhFTFBFUlNcclxuICAgIGZ1bmN0aW9uIGFycmF5RnJvbShvYmopIHtcclxuICAgICAgICByZXR1cm4gKCdsZW5ndGgnIGluIG9iaikgJiYgKG9iaiAhPT0gd2luZG93KSA/IFtdLnNsaWNlLmNhbGwob2JqKSA6IFtvYmpdO1xyXG4gICAgfVxyXG5cclxuICAgIGZ1bmN0aW9uIGZpbHRlcihjdHgsIGZuKSB7XHJcbiAgICAgICAgcmV0dXJuIFtdLmZpbHRlci5jYWxsKGN0eCwgZm4pO1xyXG4gICAgfVxyXG5cclxuICAgIGZ1bmN0aW9uIG1hcChjdHgsIGZuKSB7XHJcbiAgICAgICAgcmV0dXJuIFtdLm1hcC5jYWxsKGN0eCwgZm4pO1xyXG4gICAgfVxyXG5cclxuICAgIGZ1bmN0aW9uIG1hdGNoZXMoaXRlbSwgc2VsZWN0b3IpIHtcclxuICAgICAgICByZXR1cm4gKEVsZW1lbnQucHJvdG90eXBlLm1hdGNoZXMgfHwgRWxlbWVudC5wcm90b3R5cGUubXNNYXRjaGVzU2VsZWN0b3IpLmNhbGwoaXRlbSwgc2VsZWN0b3IpXHJcbiAgICB9XHJcblxyXG4gICAgLy8gRXZlbnRzIGhhbmRsZXIgd2l0aCBzaW1wbGUgc2NvcGVkIGV2ZW50cyBzdXBwb3J0XHJcbiAgICB2YXIgRXZlbnRIYW5kbGVyID0gZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgdGhpcy5ldmVudHMgPSB7fTtcclxuICAgIH1cclxuICAgIEV2ZW50SGFuZGxlci5wcm90b3R5cGUgPSB7XHJcbiAgICAgICAgLy8gZXZlbnQgYWNjZXB0czogJ2NsaWNrJyBvciAnY2xpY2suc2NvcGUnXHJcbiAgICAgICAgYmluZDogZnVuY3Rpb24oZXZlbnQsIGxpc3RlbmVyLCB0YXJnZXQpIHtcclxuICAgICAgICAgICAgdmFyIHR5cGUgPSBldmVudC5zcGxpdCgnLicpWzBdO1xyXG4gICAgICAgICAgICB0YXJnZXQuYWRkRXZlbnRMaXN0ZW5lcih0eXBlLCBsaXN0ZW5lciwgZmFsc2UpO1xyXG4gICAgICAgICAgICB0aGlzLmV2ZW50c1tldmVudF0gPSB7XHJcbiAgICAgICAgICAgICAgICB0eXBlOiB0eXBlLFxyXG4gICAgICAgICAgICAgICAgbGlzdGVuZXI6IGxpc3RlbmVyXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9LFxyXG4gICAgICAgIHVuYmluZDogZnVuY3Rpb24oZXZlbnQsIHRhcmdldCkge1xyXG4gICAgICAgICAgICBpZiAoZXZlbnQgaW4gdGhpcy5ldmVudHMpIHtcclxuICAgICAgICAgICAgICAgIHRhcmdldC5yZW1vdmVFdmVudExpc3RlbmVyKHRoaXMuZXZlbnRzW2V2ZW50XS50eXBlLCB0aGlzLmV2ZW50c1tldmVudF0ubGlzdGVuZXIsIGZhbHNlKTtcclxuICAgICAgICAgICAgICAgIGRlbGV0ZSB0aGlzLmV2ZW50c1tldmVudF07XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9XHJcbiAgICB9XHJcblxyXG4gICAgLy8gT2JqZWN0IERlZmluaXRpb25cclxuICAgIHZhciBXcmFwID0gZnVuY3Rpb24oc2VsZWN0b3IpIHtcclxuICAgICAgICB0aGlzLnNlbGVjdG9yID0gc2VsZWN0b3I7XHJcbiAgICAgICAgcmV0dXJuIHRoaXMuX3NldHVwKFtdKTtcclxuICAgIH1cclxuXHJcbiAgICAvLyBDT05TVFJVQ1RPUlxyXG4gICAgV3JhcC5Db25zdHJ1Y3RvciA9IGZ1bmN0aW9uKHBhcmFtLCBhdHRycykge1xyXG4gICAgICAgIHZhciBlbCA9IG5ldyBXcmFwKHBhcmFtKTtcclxuICAgICAgICByZXR1cm4gZWwuaW5pdChhdHRycyk7XHJcbiAgICB9O1xyXG5cclxuICAgIC8vIENvcmUgbWV0aG9kc1xyXG4gICAgV3JhcC5wcm90b3R5cGUgPSB7XHJcbiAgICAgICAgY29uc3RydWN0b3I6IFdyYXAsXHJcbiAgICAgICAgLyoqXHJcbiAgICAgICAgICogSW5pdGlhbGl6ZSB0aGUgb2JqZWN0IGRlcGVuZGluZyBvbiBwYXJhbSB0eXBlXHJcbiAgICAgICAgICogW2F0dHJzXSBvbmx5IHRvIGhhbmRsZSAkKGh0bWxTdHJpbmcsIHthdHRyaWJ1dGVzfSlcclxuICAgICAgICAgKi9cclxuICAgICAgICBpbml0OiBmdW5jdGlvbihhdHRycykge1xyXG4gICAgICAgICAgICAvLyBlbXB0eSBvYmplY3RcclxuICAgICAgICAgICAgaWYgKCF0aGlzLnNlbGVjdG9yKSByZXR1cm4gdGhpcztcclxuICAgICAgICAgICAgLy8gc2VsZWN0b3IgPT09IHN0cmluZ1xyXG4gICAgICAgICAgICBpZiAodHlwZW9mIHRoaXMuc2VsZWN0b3IgPT09ICdzdHJpbmcnKSB7XHJcbiAgICAgICAgICAgICAgICAvLyBpZiBsb29rcyBsaWtlIG1hcmt1cCwgdHJ5IHRvIGNyZWF0ZSBhbiBlbGVtZW50XHJcbiAgICAgICAgICAgICAgICBpZiAodGhpcy5zZWxlY3RvclswXSA9PT0gJzwnKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgdmFyIGVsZW0gPSB0aGlzLl9zZXR1cChbdGhpcy5fY3JlYXRlKHRoaXMuc2VsZWN0b3IpXSlcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gYXR0cnMgPyBlbGVtLmF0dHIoYXR0cnMpIDogZWxlbTtcclxuICAgICAgICAgICAgICAgIH0gZWxzZVxyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLl9zZXR1cChhcnJheUZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCh0aGlzLnNlbGVjdG9yKSkpXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgLy8gc2VsZWN0b3IgPT09IERPTUVsZW1lbnRcclxuICAgICAgICAgICAgaWYgKHRoaXMuc2VsZWN0b3Iubm9kZVR5cGUpXHJcbiAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5fc2V0dXAoW3RoaXMuc2VsZWN0b3JdKVxyXG4gICAgICAgICAgICBlbHNlIC8vIHNob3J0aGFuZCBmb3IgRE9NUmVhZHlcclxuICAgICAgICAgICAgICAgIGlmICh0eXBlb2YgdGhpcy5zZWxlY3RvciA9PT0gJ2Z1bmN0aW9uJylcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5fc2V0dXAoW2RvY3VtZW50XSkucmVhZHkodGhpcy5zZWxlY3RvcilcclxuICAgICAgICAgICAgLy8gQXJyYXkgbGlrZSBvYmplY3RzIChlLmcuIE5vZGVMaXN0L0hUTUxDb2xsZWN0aW9uKVxyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fc2V0dXAoYXJyYXlGcm9tKHRoaXMuc2VsZWN0b3IpKVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqXHJcbiAgICAgICAgICogQ3JlYXRlcyBhIERPTSBlbGVtZW50IGZyb20gYSBzdHJpbmdcclxuICAgICAgICAgKiBTdHJpY3RseSBzdXBwb3J0cyB0aGUgZm9ybTogJzx0YWc+JyBvciAnPHRhZy8+J1xyXG4gICAgICAgICAqL1xyXG4gICAgICAgIF9jcmVhdGU6IGZ1bmN0aW9uKHN0cikge1xyXG4gICAgICAgICAgICB2YXIgbm9kZU5hbWUgPSBzdHIuc3Vic3RyKHN0ci5pbmRleE9mKCc8JykgKyAxLCBzdHIuaW5kZXhPZignPicpIC0gMSkucmVwbGFjZSgnLycsICcnKVxyXG4gICAgICAgICAgICByZXR1cm4gZG9jdW1lbnQuY3JlYXRlRWxlbWVudChub2RlTmFtZSk7XHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKiogc2V0dXAgcHJvcGVydGllcyBhbmQgYXJyYXkgdG8gZWxlbWVudCBzZXQgKi9cclxuICAgICAgICBfc2V0dXA6IGZ1bmN0aW9uKGVsZW1lbnRzKSB7XHJcbiAgICAgICAgICAgIHZhciBpID0gMDtcclxuICAgICAgICAgICAgZm9yICg7IGkgPCBlbGVtZW50cy5sZW5ndGg7IGkrKykgZGVsZXRlIHRoaXNbaV07IC8vIGNsZWFuIHVwIG9sZCBzZXRcclxuICAgICAgICAgICAgdGhpcy5lbGVtZW50cyA9IGVsZW1lbnRzO1xyXG4gICAgICAgICAgICB0aGlzLmxlbmd0aCA9IGVsZW1lbnRzLmxlbmd0aDtcclxuICAgICAgICAgICAgZm9yIChpID0gMDsgaSA8IGVsZW1lbnRzLmxlbmd0aDsgaSsrKSB0aGlzW2ldID0gZWxlbWVudHNbaV0gLy8gbmV3IHNldFxyXG4gICAgICAgICAgICByZXR1cm4gdGhpcztcclxuICAgICAgICB9LFxyXG4gICAgICAgIF9maXJzdDogZnVuY3Rpb24oY2IsIHJldCkge1xyXG4gICAgICAgICAgICB2YXIgZiA9IHRoaXMuZWxlbWVudHNbMF07XHJcbiAgICAgICAgICAgIHJldHVybiBmID8gKGNiID8gY2IuY2FsbCh0aGlzLCBmKSA6IGYpIDogcmV0O1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqIENvbW1vbiBmdW5jdGlvbiBmb3IgY2xhc3MgbWFuaXB1bGF0aW9uICAqL1xyXG4gICAgICAgIF9jbGFzc2VzOiBmdW5jdGlvbihtZXRob2QsIGNsYXNzbmFtZSkge1xyXG4gICAgICAgICAgICB2YXIgY2xzID0gY2xhc3NuYW1lLnNwbGl0KCcgJyk7XHJcbiAgICAgICAgICAgIGlmIChjbHMubGVuZ3RoID4gMSkge1xyXG4gICAgICAgICAgICAgICAgY2xzLmZvckVhY2godGhpcy5fY2xhc3Nlcy5iaW5kKHRoaXMsIG1ldGhvZCkpXHJcbiAgICAgICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICAgICBpZiAobWV0aG9kID09PSAnY29udGFpbnMnKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgdmFyIGVsZW0gPSB0aGlzLl9maXJzdCgpO1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBlbGVtID8gZWxlbS5jbGFzc0xpc3QuY29udGFpbnMoY2xhc3NuYW1lKSA6IGZhbHNlO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgcmV0dXJuIChjbGFzc25hbWUgPT09ICcnKSA/IHRoaXMgOiB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgICAgIGl0ZW0uY2xhc3NMaXN0W21ldGhvZF0oY2xhc3NuYW1lKTtcclxuICAgICAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKlxyXG4gICAgICAgICAqIE11bHRpIHB1cnBvc2UgZnVuY3Rpb24gdG8gc2V0IG9yIGdldCBhIChrZXksIHZhbHVlKVxyXG4gICAgICAgICAqIElmIG5vIHZhbHVlLCB3b3JrcyBhcyBhIGdldHRlciBmb3IgdGhlIGdpdmVuIGtleVxyXG4gICAgICAgICAqIGtleSBjYW4gYmUgYW4gb2JqZWN0IGluIHRoZSBmb3JtIHtrZXk6IHZhbHVlLCAuLi59XHJcbiAgICAgICAgICovXHJcbiAgICAgICAgX2FjY2VzczogZnVuY3Rpb24oa2V5LCB2YWx1ZSwgZm4pIHtcclxuICAgICAgICAgICAgaWYgKHR5cGVvZiBrZXkgPT09ICdvYmplY3QnKSB7XHJcbiAgICAgICAgICAgICAgICBmb3IgKHZhciBrIGluIGtleSkge1xyXG4gICAgICAgICAgICAgICAgICAgIHRoaXMuX2FjY2VzcyhrLCBrZXlba10sIGZuKTtcclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfSBlbHNlIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gdGhpcy5fZmlyc3QoZnVuY3Rpb24oZWxlbSkge1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBmbihlbGVtLCBrZXkpO1xyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBmbihpdGVtLCBrZXksIHZhbHVlKTtcclxuICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgfSxcclxuICAgICAgICBlYWNoOiBmdW5jdGlvbihmbiwgYXJyKSB7XHJcbiAgICAgICAgICAgIGFyciA9IGFyciA/IGFyciA6IHRoaXMuZWxlbWVudHM7XHJcbiAgICAgICAgICAgIGZvciAodmFyIGkgPSAwOyBpIDwgYXJyLmxlbmd0aDsgaSsrKSB7XHJcbiAgICAgICAgICAgICAgICBpZiAoZm4uY2FsbChhcnJbaV0sIGksIGFycltpXSkgPT09IGZhbHNlKVxyXG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzO1xyXG4gICAgICAgIH1cclxuICAgIH1cclxuXHJcbiAgICAvKiogQWxsb3dzIHRvIGV4dGVuZCB3aXRoIG5ldyBtZXRob2RzICovXHJcbiAgICBXcmFwLmV4dGVuZCA9IGZ1bmN0aW9uKG1ldGhvZHMpIHtcclxuICAgICAgICBPYmplY3Qua2V5cyhtZXRob2RzKS5mb3JFYWNoKGZ1bmN0aW9uKG0pIHtcclxuICAgICAgICAgICAgV3JhcC5wcm90b3R5cGVbbV0gPSBtZXRob2RzW21dXHJcbiAgICAgICAgfSlcclxuICAgIH1cclxuXHJcbiAgICAvLyBET00gUkVBRFlcclxuICAgIFdyYXAuZXh0ZW5kKHtcclxuICAgICAgICByZWFkeTogZnVuY3Rpb24oZm4pIHtcclxuICAgICAgICAgICAgaWYgKGRvY3VtZW50LmF0dGFjaEV2ZW50ID8gZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2NvbXBsZXRlJyA6IGRvY3VtZW50LnJlYWR5U3RhdGUgIT09ICdsb2FkaW5nJykge1xyXG4gICAgICAgICAgICAgICAgZm4oKTtcclxuICAgICAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCBmbik7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgcmV0dXJuIHRoaXM7XHJcbiAgICAgICAgfVxyXG4gICAgfSlcclxuICAgIC8vIEFDQ0VTU1xyXG4gICAgV3JhcC5leHRlbmQoe1xyXG4gICAgICAgIC8qKiBHZXQgb3Igc2V0IGEgY3NzIHZhbHVlICovXHJcbiAgICAgICAgY3NzOiBmdW5jdGlvbihrZXksIHZhbHVlKSB7XHJcbiAgICAgICAgICAgIHZhciBnZXRTdHlsZSA9IGZ1bmN0aW9uKGUsIGspIHsgcmV0dXJuIGUuc3R5bGVba10gfHwgZ2V0Q29tcHV0ZWRTdHlsZShlKVtrXTsgfTtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2FjY2VzcyhrZXksIHZhbHVlLCBmdW5jdGlvbihpdGVtLCBrLCB2YWwpIHtcclxuICAgICAgICAgICAgICAgIHZhciB1bml0ID0gKHR5cGVvZiB2YWwgPT09ICdudW1iZXInKSA/ICdweCcgOiAnJztcclxuICAgICAgICAgICAgICAgIHJldHVybiB2YWwgPT09IHVuZGVmaW5lZCA/IGdldFN0eWxlKGl0ZW0sIGspIDogKGl0ZW0uc3R5bGVba10gPSB2YWwgKyB1bml0KTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKiBHZXQgYW4gYXR0cmlidXRlIG9yIHNldCBpdCAqL1xyXG4gICAgICAgIGF0dHI6IGZ1bmN0aW9uKGtleSwgdmFsdWUpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2FjY2VzcyhrZXksIHZhbHVlLCBmdW5jdGlvbihpdGVtLCBrLCB2YWwpIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiB2YWwgPT09IHVuZGVmaW5lZCA/IGl0ZW0uZ2V0QXR0cmlidXRlKGspIDogaXRlbS5zZXRBdHRyaWJ1dGUoaywgdmFsKVxyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqIEdldCBhIHByb3BlcnR5IG9yIHNldCBpdCAqL1xyXG4gICAgICAgIHByb3A6IGZ1bmN0aW9uKGtleSwgdmFsdWUpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2FjY2VzcyhrZXksIHZhbHVlLCBmdW5jdGlvbihpdGVtLCBrLCB2YWwpIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiB2YWwgPT09IHVuZGVmaW5lZCA/IGl0ZW1ba10gOiAoaXRlbVtrXSA9IHZhbCk7XHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgfSxcclxuICAgICAgICBwb3NpdGlvbjogZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9maXJzdChmdW5jdGlvbihlbGVtKSB7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4geyBsZWZ0OiBlbGVtLm9mZnNldExlZnQsIHRvcDogZWxlbS5vZmZzZXRUb3AgfVxyXG4gICAgICAgICAgICB9KTtcclxuICAgICAgICB9LFxyXG4gICAgICAgIHNjcm9sbFRvcDogZnVuY3Rpb24odmFsdWUpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2FjY2Vzcygnc2Nyb2xsVG9wJywgdmFsdWUsIGZ1bmN0aW9uKGl0ZW0sIGssIHZhbCkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHZhbCA9PT0gdW5kZWZpbmVkID8gaXRlbVtrXSA6IChpdGVtW2tdID0gdmFsKTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9LFxyXG4gICAgICAgIG91dGVySGVpZ2h0OiBmdW5jdGlvbihpbmNsdWRlTWFyZ2luKSB7XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9maXJzdChmdW5jdGlvbihlbGVtKSB7XHJcbiAgICAgICAgICAgICAgICB2YXIgc3R5bGUgPSBnZXRDb21wdXRlZFN0eWxlKGVsZW0pO1xyXG4gICAgICAgICAgICAgICAgdmFyIG1hcmdpbnMgPSBpbmNsdWRlTWFyZ2luID8gKHBhcnNlSW50KHN0eWxlLm1hcmdpblRvcCwgMTApICsgcGFyc2VJbnQoc3R5bGUubWFyZ2luQm90dG9tLCAxMCkpIDogMDtcclxuICAgICAgICAgICAgICAgIHJldHVybiBlbGVtLm9mZnNldEhlaWdodCArIG1hcmdpbnM7XHJcbiAgICAgICAgICAgIH0pO1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqXHJcbiAgICAgICAgICogRmluZCB0aGUgcG9zaXRpb24gb2YgdGhlIGZpcnN0IGVsZW1lbnQgaW4gdGhlIHNldFxyXG4gICAgICAgICAqIHJlbGF0aXZlIHRvIGl0cyBzaWJsaW5nIGVsZW1lbnRzLlxyXG4gICAgICAgICAqL1xyXG4gICAgICAgIGluZGV4OiBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2ZpcnN0KGZ1bmN0aW9uKGVsKSB7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gYXJyYXlGcm9tKGVsLnBhcmVudE5vZGUuY2hpbGRyZW4pLmluZGV4T2YoZWwpXHJcbiAgICAgICAgICAgIH0sIC0xKTtcclxuICAgICAgICB9XHJcbiAgICB9KVxyXG4gICAgLy8gTE9PS1VQXHJcbiAgICBXcmFwLmV4dGVuZCh7XHJcbiAgICAgICAgY2hpbGRyZW46IGZ1bmN0aW9uKHNlbGVjdG9yKSB7XHJcbiAgICAgICAgICAgIHZhciBjaGlsZHMgPSBbXTtcclxuICAgICAgICAgICAgdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIGNoaWxkcyA9IGNoaWxkcy5jb25jYXQobWFwKGl0ZW0uY2hpbGRyZW4sIGZ1bmN0aW9uKGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gaXRlbVxyXG4gICAgICAgICAgICAgICAgfSkpXHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIHJldHVybiBXcmFwLkNvbnN0cnVjdG9yKGNoaWxkcykuZmlsdGVyKHNlbGVjdG9yKTtcclxuICAgICAgICB9LFxyXG4gICAgICAgIHNpYmxpbmdzOiBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgdmFyIHNpYnMgPSBbXVxyXG4gICAgICAgICAgICB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgc2licyA9IHNpYnMuY29uY2F0KGZpbHRlcihpdGVtLnBhcmVudE5vZGUuY2hpbGRyZW4sIGZ1bmN0aW9uKGNoaWxkKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGNoaWxkICE9PSBpdGVtO1xyXG4gICAgICAgICAgICAgICAgfSkpXHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIHJldHVybiBXcmFwLkNvbnN0cnVjdG9yKHNpYnMpXHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKiogUmV0dXJuIHRoZSBwYXJlbnQgb2YgZWFjaCBlbGVtZW50IGluIHRoZSBjdXJyZW50IHNldCAqL1xyXG4gICAgICAgIHBhcmVudDogZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHZhciBwYXIgPSBtYXAodGhpcy5lbGVtZW50cywgZnVuY3Rpb24oaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGl0ZW0ucGFyZW50Tm9kZTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgcmV0dXJuIFdyYXAuQ29uc3RydWN0b3IocGFyKVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqIFJldHVybiBBTEwgcGFyZW50cyBvZiBlYWNoIGVsZW1lbnQgaW4gdGhlIGN1cnJlbnQgc2V0ICovXHJcbiAgICAgICAgcGFyZW50czogZnVuY3Rpb24oc2VsZWN0b3IpIHtcclxuICAgICAgICAgICAgdmFyIHBhciA9IFtdO1xyXG4gICAgICAgICAgICB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgZm9yICh2YXIgcCA9IGl0ZW0ucGFyZW50RWxlbWVudDsgcDsgcCA9IHAucGFyZW50RWxlbWVudClcclxuICAgICAgICAgICAgICAgICAgICBwYXIucHVzaChwKTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgcmV0dXJuIFdyYXAuQ29uc3RydWN0b3IocGFyKS5maWx0ZXIoc2VsZWN0b3IpXHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKipcclxuICAgICAgICAgKiBHZXQgdGhlIGRlc2NlbmRhbnRzIG9mIGVhY2ggZWxlbWVudCBpbiB0aGUgc2V0LCBmaWx0ZXJlZCBieSBhIHNlbGVjdG9yXHJcbiAgICAgICAgICogU2VsZWN0b3IgY2FuJ3Qgc3RhcnQgd2l0aCBcIj5cIiAoOnNjb3BlIG5vdCBzdXBwb3J0ZWQgb24gSUUpLlxyXG4gICAgICAgICAqL1xyXG4gICAgICAgIGZpbmQ6IGZ1bmN0aW9uKHNlbGVjdG9yKSB7XHJcbiAgICAgICAgICAgIHZhciBmb3VuZCA9IFtdXHJcbiAgICAgICAgICAgIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBmb3VuZCA9IGZvdW5kLmNvbmNhdChtYXAoaXRlbS5xdWVyeVNlbGVjdG9yQWxsKCAvKic6c2NvcGUgJyArICovIHNlbGVjdG9yKSwgZnVuY3Rpb24oZml0ZW0pIHtcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gZml0ZW1cclxuICAgICAgICAgICAgICAgIH0pKVxyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICByZXR1cm4gV3JhcC5Db25zdHJ1Y3Rvcihmb3VuZClcclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKiBmaWx0ZXIgdGhlIGFjdHVhbCBzZXQgYmFzZWQgb24gZ2l2ZW4gc2VsZWN0b3IgKi9cclxuICAgICAgICBmaWx0ZXI6IGZ1bmN0aW9uKHNlbGVjdG9yKSB7XHJcbiAgICAgICAgICAgIGlmICghc2VsZWN0b3IpIHJldHVybiB0aGlzO1xyXG4gICAgICAgICAgICB2YXIgcmVzID0gZmlsdGVyKHRoaXMuZWxlbWVudHMsIGZ1bmN0aW9uKGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiBtYXRjaGVzKGl0ZW0sIHNlbGVjdG9yKVxyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICByZXR1cm4gV3JhcC5Db25zdHJ1Y3RvcihyZXMpXHJcbiAgICAgICAgfSxcclxuICAgICAgICAvKiogV29ya3Mgb25seSB3aXRoIGEgc3RyaW5nIHNlbGVjdG9yICovXHJcbiAgICAgICAgaXM6IGZ1bmN0aW9uKHNlbGVjdG9yKSB7XHJcbiAgICAgICAgICAgIHZhciBmb3VuZCA9IGZhbHNlO1xyXG4gICAgICAgICAgICB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuICEoZm91bmQgPSBtYXRjaGVzKGl0ZW0sIHNlbGVjdG9yKSlcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgcmV0dXJuIGZvdW5kO1xyXG4gICAgICAgIH1cclxuICAgIH0pO1xyXG4gICAgLy8gRUxFTUVOVFNcclxuICAgIFdyYXAuZXh0ZW5kKHtcclxuICAgICAgICAvKipcclxuICAgICAgICAgKiBhcHBlbmQgY3VycmVudCBzZXQgdG8gZ2l2ZW4gbm9kZVxyXG4gICAgICAgICAqIGV4cGVjdHMgYSBkb20gbm9kZSBvciBzZXRcclxuICAgICAgICAgKiBpZiBlbGVtZW50IGlzIGEgc2V0LCBwcmVwZW5kcyBvbmx5IHRoZSBmaXJzdFxyXG4gICAgICAgICAqL1xyXG4gICAgICAgIGFwcGVuZFRvOiBmdW5jdGlvbihlbGVtKSB7XHJcbiAgICAgICAgICAgIGVsZW0gPSBlbGVtLm5vZGVUeXBlID8gZWxlbSA6IGVsZW0uX2ZpcnN0KClcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBlbGVtLmFwcGVuZENoaWxkKGl0ZW0pO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqXHJcbiAgICAgICAgICogQXBwZW5kIGEgZG9tTm9kZSB0byBlYWNoIGVsZW1lbnQgaW4gdGhlIHNldFxyXG4gICAgICAgICAqIGlmIGVsZW1lbnQgaXMgYSBzZXQsIGFwcGVuZCBvbmx5IHRoZSBmaXJzdFxyXG4gICAgICAgICAqL1xyXG4gICAgICAgIGFwcGVuZDogZnVuY3Rpb24oZWxlbSkge1xyXG4gICAgICAgICAgICBlbGVtID0gZWxlbS5ub2RlVHlwZSA/IGVsZW0gOiBlbGVtLl9maXJzdCgpXHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgaXRlbS5hcHBlbmRDaGlsZChlbGVtKTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKlxyXG4gICAgICAgICAqIEluc2VydCB0aGUgY3VycmVudCBzZXQgb2YgZWxlbWVudHMgYWZ0ZXIgdGhlIGVsZW1lbnRcclxuICAgICAgICAgKiB0aGF0IG1hdGNoZXMgdGhlIGdpdmVuIHNlbGVjdG9yIGluIHBhcmFtXHJcbiAgICAgICAgICovXHJcbiAgICAgICAgaW5zZXJ0QWZ0ZXI6IGZ1bmN0aW9uKHNlbGVjdG9yKSB7XHJcbiAgICAgICAgICAgIHZhciB0YXJnZXQgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKHNlbGVjdG9yKTtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICB0YXJnZXQucGFyZW50Tm9kZS5pbnNlcnRCZWZvcmUoaXRlbSwgdGFyZ2V0Lm5leHRTaWJsaW5nKTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9LFxyXG4gICAgICAgIC8qKlxyXG4gICAgICAgICAqIENsb25lcyBhbGwgZWxlbWVudCBpbiB0aGUgc2V0XHJcbiAgICAgICAgICogcmV0dXJucyBhIG5ldyBzZXQgd2l0aCB0aGUgY2xvbmVkIGVsZW1lbnRzXHJcbiAgICAgICAgICovXHJcbiAgICAgICAgY2xvbmU6IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICB2YXIgY2xvbmVzID0gbWFwKHRoaXMuZWxlbWVudHMsIGZ1bmN0aW9uKGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiBpdGVtLmNsb25lTm9kZSh0cnVlKVxyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICByZXR1cm4gV3JhcC5Db25zdHJ1Y3RvcihjbG9uZXMpO1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgLyoqIFJlbW92ZSBhbGwgbm9kZSBpbiB0aGUgc2V0IGZyb20gRE9NLiAqL1xyXG4gICAgICAgIHJlbW92ZTogZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBkZWxldGUgaXRlbS5ldmVudHM7XHJcbiAgICAgICAgICAgICAgICBkZWxldGUgaXRlbS5kYXRhO1xyXG4gICAgICAgICAgICAgICAgaWYgKGl0ZW0ucGFyZW50Tm9kZSkgaXRlbS5wYXJlbnROb2RlLnJlbW92ZUNoaWxkKGl0ZW0pO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICB0aGlzLl9zZXR1cChbXSlcclxuICAgICAgICB9XHJcbiAgICB9KVxyXG4gICAgLy8gREFUQVNFVFNcclxuICAgIFdyYXAuZXh0ZW5kKHtcclxuICAgICAgICAvKipcclxuICAgICAgICAgKiBFeHBlY3RlZCBrZXkgaW4gY2FtZWxDYXNlIGZvcm1hdFxyXG4gICAgICAgICAqIGlmIHZhbHVlIHByb3ZpZGVkIHNhdmUgZGF0YSBpbnRvIGVsZW1lbnQgc2V0XHJcbiAgICAgICAgICogaWYgbm90LCByZXR1cm4gZGF0YSBmb3IgdGhlIGZpcnN0IGVsZW1lbnRcclxuICAgICAgICAgKi9cclxuICAgICAgICBkYXRhOiBmdW5jdGlvbihrZXksIHZhbHVlKSB7XHJcbiAgICAgICAgICAgIHZhciBoYXNKU09OID0gL14oPzpcXHtbXFx3XFxXXSpcXH18XFxbW1xcd1xcV10qXFxdKSQvLFxyXG4gICAgICAgICAgICAgICAgZGF0YUF0dHIgPSAnZGF0YS0nICsga2V5LnJlcGxhY2UoL1tBLVpdL2csICctJCYnKS50b0xvd2VyQ2FzZSgpO1xyXG4gICAgICAgICAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2ZpcnN0KGZ1bmN0aW9uKGVsKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKGVsLmRhdGEgJiYgZWwuZGF0YVtrZXldKVxyXG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gZWwuZGF0YVtrZXldO1xyXG4gICAgICAgICAgICAgICAgICAgIGVsc2Uge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB2YXIgZGF0YSA9IGVsLmdldEF0dHJpYnV0ZShkYXRhQXR0cilcclxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGRhdGEgPT09ICd0cnVlJykgcmV0dXJuIHRydWU7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChkYXRhID09PSAnZmFsc2UnKSByZXR1cm4gZmFsc2U7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChkYXRhID09PSArZGF0YSArICcnKSByZXR1cm4gK2RhdGE7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChoYXNKU09OLnRlc3QoZGF0YSkpIHJldHVybiBKU09OLnBhcnNlKGRhdGEpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gZGF0YTtcclxuICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgICAgIGl0ZW0uZGF0YSA9IGl0ZW0uZGF0YSB8fCB7fTtcclxuICAgICAgICAgICAgICAgICAgICBpdGVtLmRhdGFba2V5XSA9IHZhbHVlO1xyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9XHJcbiAgICB9KVxyXG4gICAgLy8gRVZFTlRTXHJcbiAgICBXcmFwLmV4dGVuZCh7XHJcbiAgICAgICAgdHJpZ2dlcjogZnVuY3Rpb24odHlwZSkge1xyXG4gICAgICAgICAgICB0eXBlID0gdHlwZS5zcGxpdCgnLicpWzBdOyAvLyBpZ25vcmUgbmFtZXNwYWNlXHJcbiAgICAgICAgICAgIHZhciBldmVudCA9IGRvY3VtZW50LmNyZWF0ZUV2ZW50KCdIVE1MRXZlbnRzJyk7XHJcbiAgICAgICAgICAgIGV2ZW50LmluaXRFdmVudCh0eXBlLCB0cnVlLCBmYWxzZSk7XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLmVhY2goZnVuY3Rpb24oaSwgaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgaXRlbS5kaXNwYXRjaEV2ZW50KGV2ZW50KTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9LFxyXG4gICAgICAgIGJsdXI6IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy50cmlnZ2VyKCdibHVyJylcclxuICAgICAgICB9LFxyXG4gICAgICAgIGZvY3VzOiBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMudHJpZ2dlcignZm9jdXMnKVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgb246IGZ1bmN0aW9uKGV2ZW50LCBjYWxsYmFjaykge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIGlmICghaXRlbS5ldmVudHMpIGl0ZW0uZXZlbnRzID0gbmV3IEV2ZW50SGFuZGxlcigpO1xyXG4gICAgICAgICAgICAgICAgZXZlbnQuc3BsaXQoJyAnKS5mb3JFYWNoKGZ1bmN0aW9uKGV2KSB7XHJcbiAgICAgICAgICAgICAgICAgICAgaXRlbS5ldmVudHMuYmluZChldiwgY2FsbGJhY2ssIGl0ZW0pO1xyXG4gICAgICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9LFxyXG4gICAgICAgIG9mZjogZnVuY3Rpb24oZXZlbnQpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuZWFjaChmdW5jdGlvbihpLCBpdGVtKSB7XHJcbiAgICAgICAgICAgICAgICBpZiAoaXRlbS5ldmVudHMpIHtcclxuICAgICAgICAgICAgICAgICAgICBpdGVtLmV2ZW50cy51bmJpbmQoZXZlbnQsIGl0ZW0pO1xyXG4gICAgICAgICAgICAgICAgICAgIGRlbGV0ZSBpdGVtLmV2ZW50cztcclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfSlcclxuICAgICAgICB9XHJcbiAgICB9KVxyXG4gICAgLy8gQ0xBU1NFU1xyXG4gICAgV3JhcC5leHRlbmQoe1xyXG4gICAgICAgIHRvZ2dsZUNsYXNzOiBmdW5jdGlvbihjbGFzc25hbWUpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2NsYXNzZXMoJ3RvZ2dsZScsIGNsYXNzbmFtZSk7XHJcbiAgICAgICAgfSxcclxuICAgICAgICBhZGRDbGFzczogZnVuY3Rpb24oY2xhc3NuYW1lKSB7XHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzLl9jbGFzc2VzKCdhZGQnLCBjbGFzc25hbWUpO1xyXG4gICAgICAgIH0sXHJcbiAgICAgICAgcmVtb3ZlQ2xhc3M6IGZ1bmN0aW9uKGNsYXNzbmFtZSkge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5fY2xhc3NlcygncmVtb3ZlJywgY2xhc3NuYW1lKTtcclxuICAgICAgICB9LFxyXG4gICAgICAgIGhhc0NsYXNzOiBmdW5jdGlvbihjbGFzc25hbWUpIHtcclxuICAgICAgICAgICAgcmV0dXJuIHRoaXMuX2NsYXNzZXMoJ2NvbnRhaW5zJywgY2xhc3NuYW1lKTtcclxuICAgICAgICB9XHJcbiAgICB9KVxyXG5cclxuXHJcbiAgICAvKipcclxuICAgICAqIFNvbWUgYmFzaWMgZmVhdHVyZXMgaW4gdGhpcyB0ZW1wbGF0ZSByZWxpZXMgb24gQm9vdHN0cmFwXHJcbiAgICAgKiBwbHVnaW5zLCBsaWtlIENvbGxhcHNlLCBEcm9wZG93biBhbmQgVGFiLlxyXG4gICAgICogQmVsb3cgY29kZSBlbXVsYXRlcyBwbHVnaW5zIGJlaGF2aW9yIGJ5IHRvZ2dsaW5nIGNsYXNzZXNcclxuICAgICAqIGZyb20gZWxlbWVudHMgdG8gYWxsb3cgYSBtaW5pbXVtIGludGVyYWN0aW9uIHdpdGhvdXQgYW5pbWF0aW9uLlxyXG4gICAgICogLSBPbmx5IENvbGxhcHNlIGlzIHJlcXVpcmVkIHdoaWNoIGlzIHVzZWQgYnkgdGhlIHNpZGViYXIuXHJcbiAgICAgKiAtIFRhYiBhbmQgRHJvcGRvd24gYXJlIG9wdGlvbmFsIGZlYXR1cmVzLlxyXG4gICAgICovXHJcblxyXG4gICAgLy8gRW11bGF0ZSBqUXVlcnkgc3ltYm9sIHRvIHNpbXBsaWZ5IHVzYWdlXHJcbiAgICB2YXIgJCA9IFdyYXAuQ29uc3RydWN0b3I7XHJcblxyXG4gICAgLy8gRW11bGF0ZXMgQ29sbGFwc2UgcGx1Z2luXHJcbiAgICBXcmFwLmV4dGVuZCh7XHJcbiAgICAgICAgY29sbGFwc2U6IGZ1bmN0aW9uKGFjdGlvbikge1xyXG4gICAgICAgICAgICByZXR1cm4gdGhpcy5lYWNoKGZ1bmN0aW9uKGksIGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIHZhciAkaXRlbSA9ICQoaXRlbSkudHJpZ2dlcihhY3Rpb24gKyAnLmJzLmNvbGxhcHNlJyk7XHJcbiAgICAgICAgICAgICAgICBpZiAoYWN0aW9uID09PSAndG9nZ2xlJykgJGl0ZW0uY29sbGFwc2UoJGl0ZW0uaGFzQ2xhc3MoJ3Nob3cnKSA/ICdoaWRlJyA6ICdzaG93Jyk7XHJcbiAgICAgICAgICAgICAgICBlbHNlICRpdGVtW2FjdGlvbiA9PT0gJ3Nob3cnID8gJ2FkZENsYXNzJyA6ICdyZW1vdmVDbGFzcyddKCdzaG93Jyk7XHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgfVxyXG4gICAgfSlcclxuICAgIC8vIEluaXRpYWxpemF0aW9uc1xyXG4gICAgJCgnW2RhdGEtdG9nZ2xlXScpLm9uKCdjbGljaycsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICB2YXIgdGFyZ2V0ID0gJChlLmN1cnJlbnRUYXJnZXQpO1xyXG4gICAgICAgIGlmICh0YXJnZXQuaXMoJ2EnKSkgZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICAgIHN3aXRjaCAodGFyZ2V0LmRhdGEoJ3RvZ2dsZScpKSB7XHJcbiAgICAgICAgICAgIGNhc2UgJ2NvbGxhcHNlJzpcclxuICAgICAgICAgICAgICAgICQodGFyZ2V0LmF0dHIoJ2hyZWYnKSkuY29sbGFwc2UoJ3RvZ2dsZScpO1xyXG4gICAgICAgICAgICAgICAgYnJlYWs7XHJcbiAgICAgICAgICAgIGNhc2UgJ3RhYic6XHJcbiAgICAgICAgICAgICAgICB0YXJnZXQucGFyZW50KCkucGFyZW50KCkuZmluZCgnLmFjdGl2ZScpLnJlbW92ZUNsYXNzKCdhY3RpdmUnKTtcclxuICAgICAgICAgICAgICAgIHRhcmdldC5hZGRDbGFzcygnYWN0aXZlJyk7XHJcbiAgICAgICAgICAgICAgICB2YXIgdGFiUGFuZSA9ICQodGFyZ2V0LmF0dHIoJ2hyZWYnKSk7XHJcbiAgICAgICAgICAgICAgICB0YWJQYW5lLnNpYmxpbmdzKCkucmVtb3ZlQ2xhc3MoJ2FjdGl2ZSBzaG93Jyk7XHJcbiAgICAgICAgICAgICAgICB0YWJQYW5lLmFkZENsYXNzKCdhY3RpdmUgc2hvdycpO1xyXG4gICAgICAgICAgICAgICAgYnJlYWs7XHJcbiAgICAgICAgICAgIGNhc2UgJ2Ryb3Bkb3duJzpcclxuICAgICAgICAgICAgICAgIHZhciBkZCA9IHRhcmdldC5wYXJlbnQoKS50b2dnbGVDbGFzcygnc2hvdycpO1xyXG4gICAgICAgICAgICAgICAgZGQuZmluZCgnLmRyb3Bkb3duLW1lbnUnKS50b2dnbGVDbGFzcygnc2hvdycpO1xyXG4gICAgICAgICAgICAgICAgYnJlYWs7XHJcbiAgICAgICAgICAgIGRlZmF1bHQ6XHJcbiAgICAgICAgICAgICAgICBicmVhaztcclxuICAgICAgICB9XHJcbiAgICB9KVxyXG5cclxuXHJcbiAgICByZXR1cm4gV3JhcC5Db25zdHJ1Y3RvclxyXG5cclxufSkpOyIsIi8qIVxyXG4gKlxyXG4gKiBBbmdsZSAtIEJvb3RzdHJhcCBBZG1pbiBUZW1wbGF0ZVxyXG4gKlxyXG4gKiBWZXJzaW9uOiBAdmVyc2lvbkBcclxuICogQXV0aG9yOiBAYXV0aG9yQFxyXG4gKiBXZWJzaXRlOiBAdXJsQFxyXG4gKiBMaWNlbnNlOiBAbGljZW5zZUBcclxuICpcclxuICovXHJcblxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoZnVuY3Rpb24oKSB7XHJcblxyXG4gICAgICAgIC8vIFJlc3RvcmUgYm9keSBjbGFzc2VzXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICAgICAgICB2YXIgJGJvZHkgPSAkKCdib2R5Jyk7XHJcbiAgICAgICAgbmV3IFN0YXRlVG9nZ2xlcigpLnJlc3RvcmVTdGF0ZSgkYm9keSk7XHJcblxyXG4gICAgICAgIC8vIGVuYWJsZSBzZXR0aW5ncyB0b2dnbGUgYWZ0ZXIgcmVzdG9yZVxyXG4gICAgICAgICQoJyNjaGstZml4ZWQnKS5wcm9wKCdjaGVja2VkJywgJGJvZHkuaGFzQ2xhc3MoJ2xheW91dC1maXhlZCcpKTtcclxuICAgICAgICAkKCcjY2hrLWNvbGxhcHNlZCcpLnByb3AoJ2NoZWNrZWQnLCAkYm9keS5oYXNDbGFzcygnYXNpZGUtY29sbGFwc2VkJykpO1xyXG4gICAgICAgICQoJyNjaGstY29sbGFwc2VkLXRleHQnKS5wcm9wKCdjaGVja2VkJywgJGJvZHkuaGFzQ2xhc3MoJ2FzaWRlLWNvbGxhcHNlZC10ZXh0JykpO1xyXG4gICAgICAgICQoJyNjaGstYm94ZWQnKS5wcm9wKCdjaGVja2VkJywgJGJvZHkuaGFzQ2xhc3MoJ2xheW91dC1ib3hlZCcpKTtcclxuICAgICAgICAkKCcjY2hrLWZsb2F0JykucHJvcCgnY2hlY2tlZCcsICRib2R5Lmhhc0NsYXNzKCdhc2lkZS1mbG9hdCcpKTtcclxuICAgICAgICAkKCcjY2hrLWhvdmVyJykucHJvcCgnY2hlY2tlZCcsICRib2R5Lmhhc0NsYXNzKCdhc2lkZS1ob3ZlcicpKTtcclxuXHJcbiAgICAgICAgLy8gV2hlbiByZWFkeSBkaXNwbGF5IHRoZSBvZmZzaWRlYmFyXHJcbiAgICAgICAgJCgnLm9mZnNpZGViYXIuZC1ub25lJykucmVtb3ZlQ2xhc3MoJ2Qtbm9uZScpO1xyXG5cclxuICAgIH0pOyAvLyBkb2MgcmVhZHlcclxuXHJcbn0pKCk7IiwiLy8gS25vYiBjaGFydFxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdEtub2IpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRLbm9iKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4ua25vYikgcmV0dXJuO1xyXG5cclxuICAgICAgICB2YXIga25vYkxvYWRlck9wdGlvbnMxID0ge1xyXG4gICAgICAgICAgICB3aWR0aDogJzUwJScsIC8vIHJlc3BvbnNpdmVcclxuICAgICAgICAgICAgZGlzcGxheUlucHV0OiB0cnVlLFxyXG4gICAgICAgICAgICBmZ0NvbG9yOiBBUFBfQ09MT1JTWydpbmZvJ11cclxuICAgICAgICB9O1xyXG4gICAgICAgICQoJyNrbm9iLWNoYXJ0MScpLmtub2Ioa25vYkxvYWRlck9wdGlvbnMxKTtcclxuXHJcbiAgICAgICAgdmFyIGtub2JMb2FkZXJPcHRpb25zMiA9IHtcclxuICAgICAgICAgICAgd2lkdGg6ICc1MCUnLCAvLyByZXNwb25zaXZlXHJcbiAgICAgICAgICAgIGRpc3BsYXlJbnB1dDogdHJ1ZSxcclxuICAgICAgICAgICAgZmdDb2xvcjogQVBQX0NPTE9SU1sncHVycGxlJ10sXHJcbiAgICAgICAgICAgIHJlYWRPbmx5OiB0cnVlXHJcbiAgICAgICAgfTtcclxuICAgICAgICAkKCcja25vYi1jaGFydDInKS5rbm9iKGtub2JMb2FkZXJPcHRpb25zMik7XHJcblxyXG4gICAgICAgIHZhciBrbm9iTG9hZGVyT3B0aW9uczMgPSB7XHJcbiAgICAgICAgICAgIHdpZHRoOiAnNTAlJywgLy8gcmVzcG9uc2l2ZVxyXG4gICAgICAgICAgICBkaXNwbGF5SW5wdXQ6IHRydWUsXHJcbiAgICAgICAgICAgIGZnQ29sb3I6IEFQUF9DT0xPUlNbJ2luZm8nXSxcclxuICAgICAgICAgICAgYmdDb2xvcjogQVBQX0NPTE9SU1snZ3JheSddLFxyXG4gICAgICAgICAgICBhbmdsZU9mZnNldDogLTEyNSxcclxuICAgICAgICAgICAgYW5nbGVBcmM6IDI1MFxyXG4gICAgICAgIH07XHJcbiAgICAgICAgJCgnI2tub2ItY2hhcnQzJykua25vYihrbm9iTG9hZGVyT3B0aW9uczMpO1xyXG5cclxuICAgICAgICB2YXIga25vYkxvYWRlck9wdGlvbnM0ID0ge1xyXG4gICAgICAgICAgICB3aWR0aDogJzUwJScsIC8vIHJlc3BvbnNpdmVcclxuICAgICAgICAgICAgZGlzcGxheUlucHV0OiB0cnVlLFxyXG4gICAgICAgICAgICBmZ0NvbG9yOiBBUFBfQ09MT1JTWydwaW5rJ10sXHJcbiAgICAgICAgICAgIGRpc3BsYXlQcmV2aW91czogdHJ1ZSxcclxuICAgICAgICAgICAgdGhpY2tuZXNzOiAwLjEsXHJcbiAgICAgICAgICAgIGxpbmVDYXA6ICdyb3VuZCdcclxuICAgICAgICB9O1xyXG4gICAgICAgICQoJyNrbm9iLWNoYXJ0NCcpLmtub2Ioa25vYkxvYWRlck9wdGlvbnM0KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIENoYXJ0IEpTXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0Q2hhcnRKUyk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdENoYXJ0SlMoKSB7XHJcblxyXG4gICAgICAgIGlmICh0eXBlb2YgQ2hhcnQgPT09ICd1bmRlZmluZWQnKSByZXR1cm47XHJcblxyXG4gICAgICAgIC8vIHJhbmRvbSB2YWx1ZXMgZm9yIGRlbW9cclxuICAgICAgICB2YXIgckZhY3RvciA9IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICByZXR1cm4gTWF0aC5yb3VuZChNYXRoLnJhbmRvbSgpICogMTAwKTtcclxuICAgICAgICB9O1xyXG5cclxuICAgICAgICAvLyBMaW5lIGNoYXJ0XHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgdmFyIGxpbmVEYXRhID0ge1xyXG4gICAgICAgICAgICBsYWJlbHM6IFsnSmFudWFyeScsICdGZWJydWFyeScsICdNYXJjaCcsICdBcHJpbCcsICdNYXknLCAnSnVuZScsICdKdWx5J10sXHJcbiAgICAgICAgICAgIGRhdGFzZXRzOiBbe1xyXG4gICAgICAgICAgICAgICAgbGFiZWw6ICdNeSBGaXJzdCBkYXRhc2V0JyxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTE0LDEwMiwxODYsMC4yKScsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJDb2xvcjogJ3JnYmEoMTE0LDEwMiwxODYsMSknLFxyXG4gICAgICAgICAgICAgICAgcG9pbnRCb3JkZXJDb2xvcjogJyNmZmYnLFxyXG4gICAgICAgICAgICAgICAgZGF0YTogW3JGYWN0b3IoKSwgckZhY3RvcigpLCByRmFjdG9yKCksIHJGYWN0b3IoKSwgckZhY3RvcigpLCByRmFjdG9yKCksIHJGYWN0b3IoKV1cclxuICAgICAgICAgICAgfSwge1xyXG4gICAgICAgICAgICAgICAgbGFiZWw6ICdNeSBTZWNvbmQgZGF0YXNldCcsXHJcbiAgICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDM1LDE4MywyMjksMC4yKScsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJDb2xvcjogJ3JnYmEoMzUsMTgzLDIyOSwxKScsXHJcbiAgICAgICAgICAgICAgICBwb2ludEJvcmRlckNvbG9yOiAnI2ZmZicsXHJcbiAgICAgICAgICAgICAgICBkYXRhOiBbckZhY3RvcigpLCByRmFjdG9yKCksIHJGYWN0b3IoKSwgckZhY3RvcigpLCByRmFjdG9yKCksIHJGYWN0b3IoKSwgckZhY3RvcigpXVxyXG4gICAgICAgICAgICB9XVxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBsaW5lT3B0aW9ucyA9IHtcclxuICAgICAgICAgICAgbGVnZW5kOiB7XHJcbiAgICAgICAgICAgICAgICBkaXNwbGF5OiBmYWxzZVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfTtcclxuICAgICAgICB2YXIgbGluZWN0eCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFydGpzLWxpbmVjaGFydCcpLmdldENvbnRleHQoJzJkJyk7XHJcbiAgICAgICAgdmFyIGxpbmVDaGFydCA9IG5ldyBDaGFydChsaW5lY3R4LCB7XHJcbiAgICAgICAgICAgIGRhdGE6IGxpbmVEYXRhLFxyXG4gICAgICAgICAgICB0eXBlOiAnbGluZScsXHJcbiAgICAgICAgICAgIG9wdGlvbnM6IGxpbmVPcHRpb25zXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIEJhciBjaGFydFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgIHZhciBiYXJEYXRhID0ge1xyXG4gICAgICAgICAgICBsYWJlbHM6IFsnSmFudWFyeScsICdGZWJydWFyeScsICdNYXJjaCcsICdBcHJpbCcsICdNYXknLCAnSnVuZScsICdKdWx5J10sXHJcbiAgICAgICAgICAgIGRhdGFzZXRzOiBbe1xyXG4gICAgICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzIzYjdlNScsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJDb2xvcjogJyMyM2I3ZTUnLFxyXG4gICAgICAgICAgICAgICAgZGF0YTogW3JGYWN0b3IoKSwgckZhY3RvcigpLCByRmFjdG9yKCksIHJGYWN0b3IoKSwgckZhY3RvcigpLCByRmFjdG9yKCksIHJGYWN0b3IoKV1cclxuICAgICAgICAgICAgfSwge1xyXG4gICAgICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzVkOWNlYycsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJDb2xvcjogJyM1ZDljZWMnLFxyXG4gICAgICAgICAgICAgICAgZGF0YTogW3JGYWN0b3IoKSwgckZhY3RvcigpLCByRmFjdG9yKCksIHJGYWN0b3IoKSwgckZhY3RvcigpLCByRmFjdG9yKCksIHJGYWN0b3IoKV1cclxuICAgICAgICAgICAgfV1cclxuICAgICAgICB9O1xyXG5cclxuICAgICAgICB2YXIgYmFyT3B0aW9ucyA9IHtcclxuICAgICAgICAgICAgbGVnZW5kOiB7XHJcbiAgICAgICAgICAgICAgICBkaXNwbGF5OiBmYWxzZVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfTtcclxuICAgICAgICB2YXIgYmFyY3R4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoYXJ0anMtYmFyY2hhcnQnKS5nZXRDb250ZXh0KCcyZCcpO1xyXG4gICAgICAgIHZhciBiYXJDaGFydCA9IG5ldyBDaGFydChiYXJjdHgsIHtcclxuICAgICAgICAgICAgZGF0YTogYmFyRGF0YSxcclxuICAgICAgICAgICAgdHlwZTogJ2JhcicsXHJcbiAgICAgICAgICAgIG9wdGlvbnM6IGJhck9wdGlvbnNcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgLy8gIERvdWdobnV0IGNoYXJ0XHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgdmFyIGRvdWdobnV0RGF0YSA9IHtcclxuICAgICAgICAgICAgbGFiZWxzOiBbXHJcbiAgICAgICAgICAgICAgICAnUHVycGxlJyxcclxuICAgICAgICAgICAgICAgICdZZWxsb3cnLFxyXG4gICAgICAgICAgICAgICAgJ0JsdWUnXHJcbiAgICAgICAgICAgIF0sXHJcbiAgICAgICAgICAgIGRhdGFzZXRzOiBbe1xyXG4gICAgICAgICAgICAgICAgZGF0YTogWzMwMCwgNTAsIDEwMF0sXHJcbiAgICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IFtcclxuICAgICAgICAgICAgICAgICAgICAnIzcyNjZiYScsXHJcbiAgICAgICAgICAgICAgICAgICAgJyNmYWQ3MzInLFxyXG4gICAgICAgICAgICAgICAgICAgICcjMjNiN2U1J1xyXG4gICAgICAgICAgICAgICAgXSxcclxuICAgICAgICAgICAgICAgIGhvdmVyQmFja2dyb3VuZENvbG9yOiBbXHJcbiAgICAgICAgICAgICAgICAgICAgJyM3MjY2YmEnLFxyXG4gICAgICAgICAgICAgICAgICAgICcjZmFkNzMyJyxcclxuICAgICAgICAgICAgICAgICAgICAnIzIzYjdlNSdcclxuICAgICAgICAgICAgICAgIF1cclxuICAgICAgICAgICAgfV1cclxuICAgICAgICB9O1xyXG5cclxuICAgICAgICB2YXIgZG91Z2hudXRPcHRpb25zID0ge1xyXG4gICAgICAgICAgICBsZWdlbmQ6IHtcclxuICAgICAgICAgICAgICAgIGRpc3BsYXk6IGZhbHNlXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9O1xyXG4gICAgICAgIHZhciBkb3VnaG51dGN0eCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFydGpzLWRvdWdobnV0Y2hhcnQnKS5nZXRDb250ZXh0KCcyZCcpO1xyXG4gICAgICAgIHZhciBkb3VnaG51dENoYXJ0ID0gbmV3IENoYXJ0KGRvdWdobnV0Y3R4LCB7XHJcbiAgICAgICAgICAgIGRhdGE6IGRvdWdobnV0RGF0YSxcclxuICAgICAgICAgICAgdHlwZTogJ2RvdWdobnV0JyxcclxuICAgICAgICAgICAgb3B0aW9uczogZG91Z2hudXRPcHRpb25zXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIFBpZSBjaGFydFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgIHZhciBwaWVEYXRhID0ge1xyXG4gICAgICAgICAgICBsYWJlbHM6IFtcclxuICAgICAgICAgICAgICAgICdQdXJwbGUnLFxyXG4gICAgICAgICAgICAgICAgJ1llbGxvdycsXHJcbiAgICAgICAgICAgICAgICAnQmx1ZSdcclxuICAgICAgICAgICAgXSxcclxuICAgICAgICAgICAgZGF0YXNldHM6IFt7XHJcbiAgICAgICAgICAgICAgICBkYXRhOiBbMzAwLCA1MCwgMTAwXSxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogW1xyXG4gICAgICAgICAgICAgICAgICAgICcjNzI2NmJhJyxcclxuICAgICAgICAgICAgICAgICAgICAnI2ZhZDczMicsXHJcbiAgICAgICAgICAgICAgICAgICAgJyMyM2I3ZTUnXHJcbiAgICAgICAgICAgICAgICBdLFxyXG4gICAgICAgICAgICAgICAgaG92ZXJCYWNrZ3JvdW5kQ29sb3I6IFtcclxuICAgICAgICAgICAgICAgICAgICAnIzcyNjZiYScsXHJcbiAgICAgICAgICAgICAgICAgICAgJyNmYWQ3MzInLFxyXG4gICAgICAgICAgICAgICAgICAgICcjMjNiN2U1J1xyXG4gICAgICAgICAgICAgICAgXVxyXG4gICAgICAgICAgICB9XVxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBwaWVPcHRpb25zID0ge1xyXG4gICAgICAgICAgICBsZWdlbmQ6IHtcclxuICAgICAgICAgICAgICAgIGRpc3BsYXk6IGZhbHNlXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9O1xyXG4gICAgICAgIHZhciBwaWVjdHggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hhcnRqcy1waWVjaGFydCcpLmdldENvbnRleHQoJzJkJyk7XHJcbiAgICAgICAgdmFyIHBpZUNoYXJ0ID0gbmV3IENoYXJ0KHBpZWN0eCwge1xyXG4gICAgICAgICAgICBkYXRhOiBwaWVEYXRhLFxyXG4gICAgICAgICAgICB0eXBlOiAncGllJyxcclxuICAgICAgICAgICAgb3B0aW9uczogcGllT3B0aW9uc1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAvLyBQb2xhciBjaGFydFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgIHZhciBwb2xhckRhdGEgPSB7XHJcbiAgICAgICAgICAgIGRhdGFzZXRzOiBbe1xyXG4gICAgICAgICAgICAgICAgZGF0YTogW1xyXG4gICAgICAgICAgICAgICAgICAgIDExLFxyXG4gICAgICAgICAgICAgICAgICAgIDE2LFxyXG4gICAgICAgICAgICAgICAgICAgIDcsXHJcbiAgICAgICAgICAgICAgICAgICAgM1xyXG4gICAgICAgICAgICAgICAgXSxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogW1xyXG4gICAgICAgICAgICAgICAgICAgICcjZjUzMmU1JyxcclxuICAgICAgICAgICAgICAgICAgICAnIzcyNjZiYScsXHJcbiAgICAgICAgICAgICAgICAgICAgJyNmNTMyZTUnLFxyXG4gICAgICAgICAgICAgICAgICAgICcjNzI2NmJhJ1xyXG4gICAgICAgICAgICAgICAgXSxcclxuICAgICAgICAgICAgICAgIGxhYmVsOiAnTXkgZGF0YXNldCcgLy8gZm9yIGxlZ2VuZFxyXG4gICAgICAgICAgICB9XSxcclxuICAgICAgICAgICAgbGFiZWxzOiBbXHJcbiAgICAgICAgICAgICAgICAnTGFiZWwgMScsXHJcbiAgICAgICAgICAgICAgICAnTGFiZWwgMicsXHJcbiAgICAgICAgICAgICAgICAnTGFiZWwgMycsXHJcbiAgICAgICAgICAgICAgICAnTGFiZWwgNCdcclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBwb2xhck9wdGlvbnMgPSB7XHJcbiAgICAgICAgICAgIGxlZ2VuZDoge1xyXG4gICAgICAgICAgICAgICAgZGlzcGxheTogZmFsc2VcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH07XHJcbiAgICAgICAgdmFyIHBvbGFyY3R4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoYXJ0anMtcG9sYXJjaGFydCcpLmdldENvbnRleHQoJzJkJyk7XHJcbiAgICAgICAgdmFyIHBvbGFyQ2hhcnQgPSBuZXcgQ2hhcnQocG9sYXJjdHgsIHtcclxuICAgICAgICAgICAgZGF0YTogcG9sYXJEYXRhLFxyXG4gICAgICAgICAgICB0eXBlOiAncG9sYXJBcmVhJyxcclxuICAgICAgICAgICAgb3B0aW9uczogcG9sYXJPcHRpb25zXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIFJhZGFyIGNoYXJ0XHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgdmFyIHJhZGFyRGF0YSA9IHtcclxuICAgICAgICAgICAgbGFiZWxzOiBbJ0VhdGluZycsICdEcmlua2luZycsICdTbGVlcGluZycsICdEZXNpZ25pbmcnLCAnQ29kaW5nJywgJ0N5Y2xpbmcnLCAnUnVubmluZyddLFxyXG4gICAgICAgICAgICBkYXRhc2V0czogW3tcclxuICAgICAgICAgICAgICAgIGxhYmVsOiAnTXkgRmlyc3QgZGF0YXNldCcsXHJcbiAgICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDExNCwxMDIsMTg2LDAuMiknLFxyXG4gICAgICAgICAgICAgICAgYm9yZGVyQ29sb3I6ICdyZ2JhKDExNCwxMDIsMTg2LDEpJyxcclxuICAgICAgICAgICAgICAgIGRhdGE6IFs2NSwgNTksIDkwLCA4MSwgNTYsIDU1LCA0MF1cclxuICAgICAgICAgICAgfSwge1xyXG4gICAgICAgICAgICAgICAgbGFiZWw6ICdNeSBTZWNvbmQgZGF0YXNldCcsXHJcbiAgICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDE1MSwxODcsMjA1LDAuMiknLFxyXG4gICAgICAgICAgICAgICAgYm9yZGVyQ29sb3I6ICdyZ2JhKDE1MSwxODcsMjA1LDEpJyxcclxuICAgICAgICAgICAgICAgIGRhdGE6IFsyOCwgNDgsIDQwLCAxOSwgOTYsIDI3LCAxMDBdXHJcbiAgICAgICAgICAgIH1dXHJcbiAgICAgICAgfTtcclxuXHJcbiAgICAgICAgdmFyIHJhZGFyT3B0aW9ucyA9IHtcclxuICAgICAgICAgICAgbGVnZW5kOiB7XHJcbiAgICAgICAgICAgICAgICBkaXNwbGF5OiBmYWxzZVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfTtcclxuICAgICAgICB2YXIgcmFkYXJjdHggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hhcnRqcy1yYWRhcmNoYXJ0JykuZ2V0Q29udGV4dCgnMmQnKTtcclxuICAgICAgICB2YXIgcmFkYXJDaGFydCA9IG5ldyBDaGFydChyYWRhcmN0eCwge1xyXG4gICAgICAgICAgICBkYXRhOiByYWRhckRhdGEsXHJcbiAgICAgICAgICAgIHR5cGU6ICdyYWRhcicsXHJcbiAgICAgICAgICAgIG9wdGlvbnM6IHJhZGFyT3B0aW9uc1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gQ2hhcnRpc3RcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRDaGFydGlzdHMpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRDaGFydGlzdHMoKSB7XHJcblxyXG4gICAgICAgIGlmICh0eXBlb2YgQ2hhcnRpc3QgPT09ICd1bmRlZmluZWQnKSByZXR1cm47XHJcblxyXG4gICAgICAgIC8vIEJhciBiaXBvbGFyXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICAgICAgICB2YXIgZGF0YTEgPSB7XHJcbiAgICAgICAgICAgIGxhYmVsczogWydXMScsICdXMicsICdXMycsICdXNCcsICdXNScsICdXNicsICdXNycsICdXOCcsICdXOScsICdXMTAnXSxcclxuICAgICAgICAgICAgc2VyaWVzOiBbXHJcbiAgICAgICAgICAgICAgICBbMSwgMiwgNCwgOCwgNiwgLTIsIC0xLCAtNCwgLTYsIC0yXVxyXG4gICAgICAgICAgICBdXHJcbiAgICAgICAgfTtcclxuXHJcbiAgICAgICAgdmFyIG9wdGlvbnMxID0ge1xyXG4gICAgICAgICAgICBoaWdoOiAxMCxcclxuICAgICAgICAgICAgbG93OiAtMTAsXHJcbiAgICAgICAgICAgIGhlaWdodDogMjgwLFxyXG4gICAgICAgICAgICBheGlzWDoge1xyXG4gICAgICAgICAgICAgICAgbGFiZWxJbnRlcnBvbGF0aW9uRm5jOiBmdW5jdGlvbih2YWx1ZSwgaW5kZXgpIHtcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gaW5kZXggJSAyID09PSAwID8gdmFsdWUgOiBudWxsO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfTtcclxuXHJcbiAgICAgICAgbmV3IENoYXJ0aXN0LkJhcignI2N0LWJhcjEnLCBkYXRhMSwgb3B0aW9uczEpO1xyXG5cclxuICAgICAgICAvLyBCYXIgSG9yaXpvbnRhbFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAgICAgICAgbmV3IENoYXJ0aXN0LkJhcignI2N0LWJhcjInLCB7XHJcbiAgICAgICAgICAgIGxhYmVsczogWydNb25kYXknLCAnVHVlc2RheScsICdXZWRuZXNkYXknLCAnVGh1cnNkYXknLCAnRnJpZGF5JywgJ1NhdHVyZGF5JywgJ1N1bmRheSddLFxyXG4gICAgICAgICAgICBzZXJpZXM6IFtcclxuICAgICAgICAgICAgICAgIFs1LCA0LCAzLCA3LCA1LCAxMCwgM10sXHJcbiAgICAgICAgICAgICAgICBbMywgMiwgOSwgNSwgNCwgNiwgNF1cclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgc2VyaWVzQmFyRGlzdGFuY2U6IDEwLFxyXG4gICAgICAgICAgICByZXZlcnNlRGF0YTogdHJ1ZSxcclxuICAgICAgICAgICAgaG9yaXpvbnRhbEJhcnM6IHRydWUsXHJcbiAgICAgICAgICAgIGhlaWdodDogMjgwLFxyXG4gICAgICAgICAgICBheGlzWToge1xyXG4gICAgICAgICAgICAgICAgb2Zmc2V0OiA3MFxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIExpbmVcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gICAgICAgIG5ldyBDaGFydGlzdC5MaW5lKCcjY3QtbGluZTEnLCB7XHJcbiAgICAgICAgICAgIGxhYmVsczogWydNb25kYXknLCAnVHVlc2RheScsICdXZWRuZXNkYXknLCAnVGh1cnNkYXknLCAnRnJpZGF5J10sXHJcbiAgICAgICAgICAgIHNlcmllczogW1xyXG4gICAgICAgICAgICAgICAgWzEyLCA5LCA3LCA4LCA1XSxcclxuICAgICAgICAgICAgICAgIFsyLCAxLCAzLjUsIDcsIDNdLFxyXG4gICAgICAgICAgICAgICAgWzEsIDMsIDQsIDUsIDZdXHJcbiAgICAgICAgICAgIF1cclxuICAgICAgICB9LCB7XHJcbiAgICAgICAgICAgIGZ1bGxXaWR0aDogdHJ1ZSxcclxuICAgICAgICAgICAgaGVpZ2h0OiAyODAsXHJcbiAgICAgICAgICAgIGNoYXJ0UGFkZGluZzoge1xyXG4gICAgICAgICAgICAgICAgcmlnaHQ6IDQwXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9KTtcclxuXHJcblxyXG4gICAgICAgIC8vIFNWRyBBbmltYXRpb25cclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuICAgICAgICB2YXIgY2hhcnQxID0gbmV3IENoYXJ0aXN0LkxpbmUoJyNjdC1saW5lMycsIHtcclxuICAgICAgICAgICAgbGFiZWxzOiBbJ01vbicsICdUdWUnLCAnV2VkJywgJ1RodScsICdGcmknLCAnU2F0J10sXHJcbiAgICAgICAgICAgIHNlcmllczogW1xyXG4gICAgICAgICAgICAgICAgWzEsIDUsIDIsIDUsIDQsIDNdLFxyXG4gICAgICAgICAgICAgICAgWzIsIDMsIDQsIDgsIDEsIDJdLFxyXG4gICAgICAgICAgICAgICAgWzUsIDQsIDMsIDIsIDEsIDAuNV1cclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgbG93OiAwLFxyXG4gICAgICAgICAgICBzaG93QXJlYTogdHJ1ZSxcclxuICAgICAgICAgICAgc2hvd1BvaW50OiBmYWxzZSxcclxuICAgICAgICAgICAgZnVsbFdpZHRoOiB0cnVlLFxyXG4gICAgICAgICAgICBoZWlnaHQ6IDMwMFxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICBjaGFydDEub24oJ2RyYXcnLCBmdW5jdGlvbihkYXRhKSB7XHJcbiAgICAgICAgICAgIGlmIChkYXRhLnR5cGUgPT09ICdsaW5lJyB8fCBkYXRhLnR5cGUgPT09ICdhcmVhJykge1xyXG4gICAgICAgICAgICAgICAgZGF0YS5lbGVtZW50LmFuaW1hdGUoe1xyXG4gICAgICAgICAgICAgICAgICAgIGQ6IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgYmVnaW46IDIwMDAgKiBkYXRhLmluZGV4LFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBkdXI6IDIwMDAsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGZyb206IGRhdGEucGF0aC5jbG9uZSgpLnNjYWxlKDEsIDApLnRyYW5zbGF0ZSgwLCBkYXRhLmNoYXJ0UmVjdC5oZWlnaHQoKSkuc3RyaW5naWZ5KCksXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHRvOiBkYXRhLnBhdGguY2xvbmUoKS5zdHJpbmdpZnkoKSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgZWFzaW5nOiBDaGFydGlzdC5TdmcuRWFzaW5nLmVhc2VPdXRRdWludFxyXG4gICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcblxyXG5cclxuICAgICAgICAvLyBTbGltIGFuaW1hdGlvblxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG5cclxuICAgICAgICB2YXIgY2hhcnQgPSBuZXcgQ2hhcnRpc3QuTGluZSgnI2N0LWxpbmUyJywge1xyXG4gICAgICAgICAgICBsYWJlbHM6IFsnMScsICcyJywgJzMnLCAnNCcsICc1JywgJzYnLCAnNycsICc4JywgJzknLCAnMTAnLCAnMTEnLCAnMTInXSxcclxuICAgICAgICAgICAgc2VyaWVzOiBbXHJcbiAgICAgICAgICAgICAgICBbMTIsIDksIDcsIDgsIDUsIDQsIDYsIDIsIDMsIDMsIDQsIDZdLFxyXG4gICAgICAgICAgICAgICAgWzQsIDUsIDMsIDcsIDMsIDUsIDUsIDMsIDQsIDQsIDUsIDVdLFxyXG4gICAgICAgICAgICAgICAgWzUsIDMsIDQsIDUsIDYsIDMsIDMsIDQsIDUsIDYsIDMsIDRdLFxyXG4gICAgICAgICAgICAgICAgWzMsIDQsIDUsIDYsIDcsIDYsIDQsIDUsIDYsIDcsIDYsIDNdXHJcbiAgICAgICAgICAgIF1cclxuICAgICAgICB9LCB7XHJcbiAgICAgICAgICAgIGxvdzogMCxcclxuICAgICAgICAgICAgaGVpZ2h0OiAzMDBcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgLy8gTGV0J3MgcHV0IGEgc2VxdWVuY2UgbnVtYmVyIGFzaWRlIHNvIHdlIGNhbiB1c2UgaXQgaW4gdGhlIGV2ZW50IGNhbGxiYWNrc1xyXG4gICAgICAgIHZhciBzZXEgPSAwLFxyXG4gICAgICAgICAgICBkZWxheXMgPSA4MCxcclxuICAgICAgICAgICAgZHVyYXRpb25zID0gNTAwO1xyXG5cclxuICAgICAgICAvLyBPbmNlIHRoZSBjaGFydCBpcyBmdWxseSBjcmVhdGVkIHdlIHJlc2V0IHRoZSBzZXF1ZW5jZVxyXG4gICAgICAgIGNoYXJ0Lm9uKCdjcmVhdGVkJywgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHNlcSA9IDA7XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIE9uIGVhY2ggZHJhd24gZWxlbWVudCBieSBDaGFydGlzdCB3ZSB1c2UgdGhlIENoYXJ0aXN0LlN2ZyBBUEkgdG8gdHJpZ2dlciBTTUlMIGFuaW1hdGlvbnNcclxuICAgICAgICBjaGFydC5vbignZHJhdycsIGZ1bmN0aW9uKGRhdGEpIHtcclxuICAgICAgICAgICAgc2VxKys7XHJcblxyXG4gICAgICAgICAgICBpZiAoZGF0YS50eXBlID09PSAnbGluZScpIHtcclxuICAgICAgICAgICAgICAgIC8vIElmIHRoZSBkcmF3biBlbGVtZW50IGlzIGEgbGluZSB3ZSBkbyBhIHNpbXBsZSBvcGFjaXR5IGZhZGUgaW4uIFRoaXMgY291bGQgYWxzbyBiZSBhY2hpZXZlZCB1c2luZyBDU1MzIGFuaW1hdGlvbnMuXHJcbiAgICAgICAgICAgICAgICBkYXRhLmVsZW1lbnQuYW5pbWF0ZSh7XHJcbiAgICAgICAgICAgICAgICAgICAgb3BhY2l0eToge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBUaGUgZGVsYXkgd2hlbiB3ZSBsaWtlIHRvIHN0YXJ0IHRoZSBhbmltYXRpb25cclxuICAgICAgICAgICAgICAgICAgICAgICAgYmVnaW46IHNlcSAqIGRlbGF5cyArIDEwMDAsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIER1cmF0aW9uIG9mIHRoZSBhbmltYXRpb25cclxuICAgICAgICAgICAgICAgICAgICAgICAgZHVyOiBkdXJhdGlvbnMsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIC8vIFRoZSB2YWx1ZSB3aGVyZSB0aGUgYW5pbWF0aW9uIHNob3VsZCBzdGFydFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBmcm9tOiAwLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAvLyBUaGUgdmFsdWUgd2hlcmUgaXQgc2hvdWxkIGVuZFxyXG4gICAgICAgICAgICAgICAgICAgICAgICB0bzogMVxyXG4gICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICB9IGVsc2UgaWYgKGRhdGEudHlwZSA9PT0gJ2xhYmVsJyAmJiBkYXRhLmF4aXMgPT09ICd4Jykge1xyXG4gICAgICAgICAgICAgICAgZGF0YS5lbGVtZW50LmFuaW1hdGUoe1xyXG4gICAgICAgICAgICAgICAgICAgIHk6IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgYmVnaW46IHNlcSAqIGRlbGF5cyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgZHVyOiBkdXJhdGlvbnMsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGZyb206IGRhdGEueSArIDEwMCxcclxuICAgICAgICAgICAgICAgICAgICAgICAgdG86IGRhdGEueSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgLy8gV2UgY2FuIHNwZWNpZnkgYW4gZWFzaW5nIGZ1bmN0aW9uIGZyb20gQ2hhcnRpc3QuU3ZnLkVhc2luZ1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBlYXNpbmc6ICdlYXNlT3V0UXVhcnQnXHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoZGF0YS50eXBlID09PSAnbGFiZWwnICYmIGRhdGEuYXhpcyA9PT0gJ3knKSB7XHJcbiAgICAgICAgICAgICAgICBkYXRhLmVsZW1lbnQuYW5pbWF0ZSh7XHJcbiAgICAgICAgICAgICAgICAgICAgeDoge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBiZWdpbjogc2VxICogZGVsYXlzLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBkdXI6IGR1cmF0aW9ucyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgZnJvbTogZGF0YS54IC0gMTAwLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICB0bzogZGF0YS54LFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBlYXNpbmc6ICdlYXNlT3V0UXVhcnQnXHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoZGF0YS50eXBlID09PSAncG9pbnQnKSB7XHJcbiAgICAgICAgICAgICAgICBkYXRhLmVsZW1lbnQuYW5pbWF0ZSh7XHJcbiAgICAgICAgICAgICAgICAgICAgeDE6IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgYmVnaW46IHNlcSAqIGRlbGF5cyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgZHVyOiBkdXJhdGlvbnMsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGZyb206IGRhdGEueCAtIDEwLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICB0bzogZGF0YS54LFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBlYXNpbmc6ICdlYXNlT3V0UXVhcnQnXHJcbiAgICAgICAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICAgICAgICB4Mjoge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBiZWdpbjogc2VxICogZGVsYXlzLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBkdXI6IGR1cmF0aW9ucyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgZnJvbTogZGF0YS54IC0gMTAsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHRvOiBkYXRhLngsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGVhc2luZzogJ2Vhc2VPdXRRdWFydCdcclxuICAgICAgICAgICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAgICAgICAgIG9wYWNpdHk6IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgYmVnaW46IHNlcSAqIGRlbGF5cyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgZHVyOiBkdXJhdGlvbnMsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGZyb206IDAsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHRvOiAxLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBlYXNpbmc6ICdlYXNlT3V0UXVhcnQnXHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoZGF0YS50eXBlID09PSAnZ3JpZCcpIHtcclxuICAgICAgICAgICAgICAgIC8vIFVzaW5nIGRhdGEuYXhpcyB3ZSBnZXQgeCBvciB5IHdoaWNoIHdlIGNhbiB1c2UgdG8gY29uc3RydWN0IG91ciBhbmltYXRpb24gZGVmaW5pdGlvbiBvYmplY3RzXHJcbiAgICAgICAgICAgICAgICB2YXIgcG9zMUFuaW1hdGlvbiA9IHtcclxuICAgICAgICAgICAgICAgICAgICBiZWdpbjogc2VxICogZGVsYXlzLFxyXG4gICAgICAgICAgICAgICAgICAgIGR1cjogZHVyYXRpb25zLFxyXG4gICAgICAgICAgICAgICAgICAgIGZyb206IGRhdGFbZGF0YS5heGlzLnVuaXRzLnBvcyArICcxJ10gLSAzMCxcclxuICAgICAgICAgICAgICAgICAgICB0bzogZGF0YVtkYXRhLmF4aXMudW5pdHMucG9zICsgJzEnXSxcclxuICAgICAgICAgICAgICAgICAgICBlYXNpbmc6ICdlYXNlT3V0UXVhcnQnXHJcbiAgICAgICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgICAgIHZhciBwb3MyQW5pbWF0aW9uID0ge1xyXG4gICAgICAgICAgICAgICAgICAgIGJlZ2luOiBzZXEgKiBkZWxheXMsXHJcbiAgICAgICAgICAgICAgICAgICAgZHVyOiBkdXJhdGlvbnMsXHJcbiAgICAgICAgICAgICAgICAgICAgZnJvbTogZGF0YVtkYXRhLmF4aXMudW5pdHMucG9zICsgJzInXSAtIDEwMCxcclxuICAgICAgICAgICAgICAgICAgICB0bzogZGF0YVtkYXRhLmF4aXMudW5pdHMucG9zICsgJzInXSxcclxuICAgICAgICAgICAgICAgICAgICBlYXNpbmc6ICdlYXNlT3V0UXVhcnQnXHJcbiAgICAgICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgICAgIHZhciBhbmltYXRpb25zID0ge307XHJcbiAgICAgICAgICAgICAgICBhbmltYXRpb25zW2RhdGEuYXhpcy51bml0cy5wb3MgKyAnMSddID0gcG9zMUFuaW1hdGlvbjtcclxuICAgICAgICAgICAgICAgIGFuaW1hdGlvbnNbZGF0YS5heGlzLnVuaXRzLnBvcyArICcyJ10gPSBwb3MyQW5pbWF0aW9uO1xyXG4gICAgICAgICAgICAgICAgYW5pbWF0aW9uc1snb3BhY2l0eSddID0ge1xyXG4gICAgICAgICAgICAgICAgICAgIGJlZ2luOiBzZXEgKiBkZWxheXMsXHJcbiAgICAgICAgICAgICAgICAgICAgZHVyOiBkdXJhdGlvbnMsXHJcbiAgICAgICAgICAgICAgICAgICAgZnJvbTogMCxcclxuICAgICAgICAgICAgICAgICAgICB0bzogMSxcclxuICAgICAgICAgICAgICAgICAgICBlYXNpbmc6ICdlYXNlT3V0UXVhcnQnXHJcbiAgICAgICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgICAgIGRhdGEuZWxlbWVudC5hbmltYXRlKGFuaW1hdGlvbnMpO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIEZvciB0aGUgc2FrZSBvZiB0aGUgZXhhbXBsZSB3ZSB1cGRhdGUgdGhlIGNoYXJ0IGV2ZXJ5IHRpbWUgaXQncyBjcmVhdGVkIHdpdGggYSBkZWxheSBvZiAxMCBzZWNvbmRzXHJcbiAgICAgICAgY2hhcnQub24oJ2NyZWF0ZWQnLCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgaWYgKHdpbmRvdy5fX2V4YW1wbGVBbmltYXRlVGltZW91dCkge1xyXG4gICAgICAgICAgICAgICAgY2xlYXJUaW1lb3V0KHdpbmRvdy5fX2V4YW1wbGVBbmltYXRlVGltZW91dCk7XHJcbiAgICAgICAgICAgICAgICB3aW5kb3cuX19leGFtcGxlQW5pbWF0ZVRpbWVvdXQgPSBudWxsO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIHdpbmRvdy5fX2V4YW1wbGVBbmltYXRlVGltZW91dCA9IHNldFRpbWVvdXQoY2hhcnQudXBkYXRlLmJpbmQoY2hhcnQpLCAxMjAwMCk7XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBFYXN5cGllIGNoYXJ0IExvYWRlclxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdEVhc3lQaWVDaGFydCk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdEVhc3lQaWVDaGFydCgpIHtcclxuXHJcbiAgICAgICAgaWYgKCEkLmZuLmVhc3lQaWVDaGFydCkgcmV0dXJuO1xyXG5cclxuICAgICAgICAvLyBVc2FnZSB2aWEgZGF0YSBhdHRyaWJ1dGVzXHJcbiAgICAgICAgLy8gPGRpdiBjbGFzcz1cImVhc3lwaWUtY2hhcnRcIiBkYXRhLWVhc3lwaWVjaGFydCBkYXRhLXBlcmNlbnQ9XCJYXCIgZGF0YS1vcHRpb25OYW1lPVwidmFsdWVcIj48L2Rpdj5cclxuICAgICAgICAkKCdbZGF0YS1lYXN5cGllY2hhcnRdJykuZWFjaChmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgdmFyICRlbGVtID0gJCh0aGlzKTtcclxuICAgICAgICAgICAgdmFyIG9wdGlvbnMgPSAkZWxlbS5kYXRhKCk7XHJcbiAgICAgICAgICAgICRlbGVtLmVhc3lQaWVDaGFydChvcHRpb25zIHx8IHt9KTtcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgLy8gcHJvZ3JhbW1hdGljIHVzYWdlXHJcbiAgICAgICAgdmFyIHBpZU9wdGlvbnMxID0ge1xyXG4gICAgICAgICAgICBhbmltYXRlOiB7XHJcbiAgICAgICAgICAgICAgICBkdXJhdGlvbjogODAwLFxyXG4gICAgICAgICAgICAgICAgZW5hYmxlZDogdHJ1ZVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICBiYXJDb2xvcjogQVBQX0NPTE9SU1snc3VjY2VzcyddLFxyXG4gICAgICAgICAgICB0cmFja0NvbG9yOiBmYWxzZSxcclxuICAgICAgICAgICAgc2NhbGVDb2xvcjogZmFsc2UsXHJcbiAgICAgICAgICAgIGxpbmVXaWR0aDogMTAsXHJcbiAgICAgICAgICAgIGxpbmVDYXA6ICdjaXJjbGUnXHJcbiAgICAgICAgfTtcclxuICAgICAgICAkKCcjZWFzeXBpZTEnKS5lYXN5UGllQ2hhcnQocGllT3B0aW9uczEpO1xyXG5cclxuICAgICAgICB2YXIgcGllT3B0aW9uczIgPSB7XHJcbiAgICAgICAgICAgIGFuaW1hdGU6IHtcclxuICAgICAgICAgICAgICAgIGR1cmF0aW9uOiA4MDAsXHJcbiAgICAgICAgICAgICAgICBlbmFibGVkOiB0cnVlXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGJhckNvbG9yOiBBUFBfQ09MT1JTWyd3YXJuaW5nJ10sXHJcbiAgICAgICAgICAgIHRyYWNrQ29sb3I6IGZhbHNlLFxyXG4gICAgICAgICAgICBzY2FsZUNvbG9yOiBmYWxzZSxcclxuICAgICAgICAgICAgbGluZVdpZHRoOiA0LFxyXG4gICAgICAgICAgICBsaW5lQ2FwOiAnY2lyY2xlJ1xyXG4gICAgICAgIH07XHJcbiAgICAgICAgJCgnI2Vhc3lwaWUyJykuZWFzeVBpZUNoYXJ0KHBpZU9wdGlvbnMyKTtcclxuXHJcbiAgICAgICAgdmFyIHBpZU9wdGlvbnMzID0ge1xyXG4gICAgICAgICAgICBhbmltYXRlOiB7XHJcbiAgICAgICAgICAgICAgICBkdXJhdGlvbjogODAwLFxyXG4gICAgICAgICAgICAgICAgZW5hYmxlZDogdHJ1ZVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICBiYXJDb2xvcjogQVBQX0NPTE9SU1snZGFuZ2VyJ10sXHJcbiAgICAgICAgICAgIHRyYWNrQ29sb3I6IGZhbHNlLFxyXG4gICAgICAgICAgICBzY2FsZUNvbG9yOiBBUFBfQ09MT1JTWydncmF5J10sXHJcbiAgICAgICAgICAgIGxpbmVXaWR0aDogMTUsXHJcbiAgICAgICAgICAgIGxpbmVDYXA6ICdjaXJjbGUnXHJcbiAgICAgICAgfTtcclxuICAgICAgICAkKCcjZWFzeXBpZTMnKS5lYXN5UGllQ2hhcnQocGllT3B0aW9uczMpO1xyXG5cclxuICAgICAgICB2YXIgcGllT3B0aW9uczQgPSB7XHJcbiAgICAgICAgICAgIGFuaW1hdGU6IHtcclxuICAgICAgICAgICAgICAgIGR1cmF0aW9uOiA4MDAsXHJcbiAgICAgICAgICAgICAgICBlbmFibGVkOiB0cnVlXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGJhckNvbG9yOiBBUFBfQ09MT1JTWydkYW5nZXInXSxcclxuICAgICAgICAgICAgdHJhY2tDb2xvcjogQVBQX0NPTE9SU1sneWVsbG93J10sXHJcbiAgICAgICAgICAgIHNjYWxlQ29sb3I6IEFQUF9DT0xPUlNbJ2dyYXktZGFyayddLFxyXG4gICAgICAgICAgICBsaW5lV2lkdGg6IDE1LFxyXG4gICAgICAgICAgICBsaW5lQ2FwOiAnY2lyY2xlJ1xyXG4gICAgICAgIH07XHJcbiAgICAgICAgJCgnI2Vhc3lwaWU0JykuZWFzeVBpZUNoYXJ0KHBpZU9wdGlvbnM0KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIENIQVJUIFNQTElORVxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0RmxvdFNwbGluZSk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdEZsb3RTcGxpbmUoKSB7XHJcblxyXG4gICAgICAgIHZhciBkYXRhID0gW3tcclxuICAgICAgICAgICAgXCJsYWJlbFwiOiBcIlVuaXF1ZXNcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiM3NjgyOTRcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IFtcclxuICAgICAgICAgICAgICAgIFtcIk1hclwiLCA3MF0sXHJcbiAgICAgICAgICAgICAgICBbXCJBcHJcIiwgODVdLFxyXG4gICAgICAgICAgICAgICAgW1wiTWF5XCIsIDU5XSxcclxuICAgICAgICAgICAgICAgIFtcIkp1blwiLCA5M10sXHJcbiAgICAgICAgICAgICAgICBbXCJKdWxcIiwgNjZdLFxyXG4gICAgICAgICAgICAgICAgW1wiQXVnXCIsIDg2XSxcclxuICAgICAgICAgICAgICAgIFtcIlNlcFwiLCA2MF1cclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgXCJsYWJlbFwiOiBcIlJlY3VycmVudFwiLFxyXG4gICAgICAgICAgICBcImNvbG9yXCI6IFwiIzFmOTJmZVwiLFxyXG4gICAgICAgICAgICBcImRhdGFcIjogW1xyXG4gICAgICAgICAgICAgICAgW1wiTWFyXCIsIDIxXSxcclxuICAgICAgICAgICAgICAgIFtcIkFwclwiLCAxMl0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXlcIiwgMjddLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVuXCIsIDI0XSxcclxuICAgICAgICAgICAgICAgIFtcIkp1bFwiLCAxNl0sXHJcbiAgICAgICAgICAgICAgICBbXCJBdWdcIiwgMzldLFxyXG4gICAgICAgICAgICAgICAgW1wiU2VwXCIsIDE1XVxyXG4gICAgICAgICAgICBdXHJcbiAgICAgICAgfV07XHJcblxyXG4gICAgICAgIHZhciBkYXRhdjIgPSBbe1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiSG91cnNcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiMyM2I3ZTVcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IFtcclxuICAgICAgICAgICAgICAgIFtcIkphblwiLCA3MF0sXHJcbiAgICAgICAgICAgICAgICBbXCJGZWJcIiwgMjBdLFxyXG4gICAgICAgICAgICAgICAgW1wiTWFyXCIsIDcwXSxcclxuICAgICAgICAgICAgICAgIFtcIkFwclwiLCA4NV0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXlcIiwgNTldLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVuXCIsIDkzXSxcclxuICAgICAgICAgICAgICAgIFtcIkp1bFwiLCA2Nl0sXHJcbiAgICAgICAgICAgICAgICBbXCJBdWdcIiwgODZdLFxyXG4gICAgICAgICAgICAgICAgW1wiU2VwXCIsIDYwXSxcclxuICAgICAgICAgICAgICAgIFtcIk9jdFwiLCA2MF0sXHJcbiAgICAgICAgICAgICAgICBbXCJOb3ZcIiwgMTJdLFxyXG4gICAgICAgICAgICAgICAgW1wiRGVjXCIsIDUwXVxyXG4gICAgICAgICAgICBdXHJcbiAgICAgICAgfSwge1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiQ29tbWl0c1wiLFxyXG4gICAgICAgICAgICBcImNvbG9yXCI6IFwiIzcyNjZiYVwiLFxyXG4gICAgICAgICAgICBcImRhdGFcIjogW1xyXG4gICAgICAgICAgICAgICAgW1wiSmFuXCIsIDIwXSxcclxuICAgICAgICAgICAgICAgIFtcIkZlYlwiLCA3MF0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXJcIiwgMzBdLFxyXG4gICAgICAgICAgICAgICAgW1wiQXByXCIsIDUwXSxcclxuICAgICAgICAgICAgICAgIFtcIk1heVwiLCA4NV0sXHJcbiAgICAgICAgICAgICAgICBbXCJKdW5cIiwgNDNdLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVsXCIsIDk2XSxcclxuICAgICAgICAgICAgICAgIFtcIkF1Z1wiLCAzNl0sXHJcbiAgICAgICAgICAgICAgICBbXCJTZXBcIiwgODBdLFxyXG4gICAgICAgICAgICAgICAgW1wiT2N0XCIsIDEwXSxcclxuICAgICAgICAgICAgICAgIFtcIk5vdlwiLCA3Ml0sXHJcbiAgICAgICAgICAgICAgICBbXCJEZWNcIiwgMzFdXHJcbiAgICAgICAgICAgIF1cclxuICAgICAgICB9XTtcclxuXHJcbiAgICAgICAgdmFyIGRhdGF2MyA9IFt7XHJcbiAgICAgICAgICAgIFwibGFiZWxcIjogXCJIb21lXCIsXHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjMWJhM2NkXCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiBbXHJcbiAgICAgICAgICAgICAgICBbXCIxXCIsIDM4XSxcclxuICAgICAgICAgICAgICAgIFtcIjJcIiwgNDBdLFxyXG4gICAgICAgICAgICAgICAgW1wiM1wiLCA0Ml0sXHJcbiAgICAgICAgICAgICAgICBbXCI0XCIsIDQ4XSxcclxuICAgICAgICAgICAgICAgIFtcIjVcIiwgNTBdLFxyXG4gICAgICAgICAgICAgICAgW1wiNlwiLCA3MF0sXHJcbiAgICAgICAgICAgICAgICBbXCI3XCIsIDE0NV0sXHJcbiAgICAgICAgICAgICAgICBbXCI4XCIsIDcwXSxcclxuICAgICAgICAgICAgICAgIFtcIjlcIiwgNTldLFxyXG4gICAgICAgICAgICAgICAgW1wiMTBcIiwgNDhdLFxyXG4gICAgICAgICAgICAgICAgW1wiMTFcIiwgMzhdLFxyXG4gICAgICAgICAgICAgICAgW1wiMTJcIiwgMjldLFxyXG4gICAgICAgICAgICAgICAgW1wiMTNcIiwgMzBdLFxyXG4gICAgICAgICAgICAgICAgW1wiMTRcIiwgMjJdLFxyXG4gICAgICAgICAgICAgICAgW1wiMTVcIiwgMjhdXHJcbiAgICAgICAgICAgIF1cclxuICAgICAgICB9LCB7XHJcbiAgICAgICAgICAgIFwibGFiZWxcIjogXCJPdmVyYWxsXCIsXHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjM2EzZjUxXCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiBbXHJcbiAgICAgICAgICAgICAgICBbXCIxXCIsIDE2XSxcclxuICAgICAgICAgICAgICAgIFtcIjJcIiwgMThdLFxyXG4gICAgICAgICAgICAgICAgW1wiM1wiLCAxN10sXHJcbiAgICAgICAgICAgICAgICBbXCI0XCIsIDE2XSxcclxuICAgICAgICAgICAgICAgIFtcIjVcIiwgMzBdLFxyXG4gICAgICAgICAgICAgICAgW1wiNlwiLCAxMTBdLFxyXG4gICAgICAgICAgICAgICAgW1wiN1wiLCAxOV0sXHJcbiAgICAgICAgICAgICAgICBbXCI4XCIsIDE4XSxcclxuICAgICAgICAgICAgICAgIFtcIjlcIiwgMTEwXSxcclxuICAgICAgICAgICAgICAgIFtcIjEwXCIsIDE5XSxcclxuICAgICAgICAgICAgICAgIFtcIjExXCIsIDE2XSxcclxuICAgICAgICAgICAgICAgIFtcIjEyXCIsIDEwXSxcclxuICAgICAgICAgICAgICAgIFtcIjEzXCIsIDIwXSxcclxuICAgICAgICAgICAgICAgIFtcIjE0XCIsIDEwXSxcclxuICAgICAgICAgICAgICAgIFtcIjE1XCIsIDIwXVxyXG4gICAgICAgICAgICBdXHJcbiAgICAgICAgfV07XHJcblxyXG4gICAgICAgIHZhciBvcHRpb25zID0ge1xyXG4gICAgICAgICAgICBzZXJpZXM6IHtcclxuICAgICAgICAgICAgICAgIGxpbmVzOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgc2hvdzogZmFsc2VcclxuICAgICAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgICAgICBwb2ludHM6IHtcclxuICAgICAgICAgICAgICAgICAgICBzaG93OiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgIHJhZGl1czogNFxyXG4gICAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICAgIHNwbGluZXM6IHtcclxuICAgICAgICAgICAgICAgICAgICBzaG93OiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgIHRlbnNpb246IDAuNCxcclxuICAgICAgICAgICAgICAgICAgICBsaW5lV2lkdGg6IDEsXHJcbiAgICAgICAgICAgICAgICAgICAgZmlsbDogMC41XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGdyaWQ6IHtcclxuICAgICAgICAgICAgICAgIGJvcmRlckNvbG9yOiAnI2VlZScsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJXaWR0aDogMSxcclxuICAgICAgICAgICAgICAgIGhvdmVyYWJsZTogdHJ1ZSxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmY2ZjZmMnXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIHRvb2x0aXA6IHRydWUsXHJcbiAgICAgICAgICAgIHRvb2x0aXBPcHRzOiB7XHJcbiAgICAgICAgICAgICAgICBjb250ZW50OiBmdW5jdGlvbihsYWJlbCwgeCwgeSkgeyByZXR1cm4geCArICcgOiAnICsgeTsgfVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICB4YXhpczoge1xyXG4gICAgICAgICAgICAgICAgdGlja0NvbG9yOiAnI2ZjZmNmYycsXHJcbiAgICAgICAgICAgICAgICBtb2RlOiAnY2F0ZWdvcmllcydcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgeWF4aXM6IHtcclxuICAgICAgICAgICAgICAgIG1pbjogMCxcclxuICAgICAgICAgICAgICAgIG1heDogMTUwLCAvLyBvcHRpb25hbDogdXNlIGl0IGZvciBhIGNsZWFyIHJlcHJlc2V0YXRpb25cclxuICAgICAgICAgICAgICAgIHRpY2tDb2xvcjogJyNlZWUnLFxyXG4gICAgICAgICAgICAgICAgLy9wb3NpdGlvbjogJ3JpZ2h0JyBvciAnbGVmdCcsXHJcbiAgICAgICAgICAgICAgICB0aWNrRm9ybWF0dGVyOiBmdW5jdGlvbih2KSB7XHJcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHYgLyogKyAnIHZpc2l0b3JzJyovIDtcclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgc2hhZG93U2l6ZTogMFxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBjaGFydCA9ICQoJy5jaGFydC1zcGxpbmUnKTtcclxuICAgICAgICBpZiAoY2hhcnQubGVuZ3RoKVxyXG4gICAgICAgICAgICAkLnBsb3QoY2hhcnQsIGRhdGEsIG9wdGlvbnMpO1xyXG5cclxuICAgICAgICB2YXIgY2hhcnR2MiA9ICQoJy5jaGFydC1zcGxpbmV2MicpO1xyXG4gICAgICAgIGlmIChjaGFydHYyLmxlbmd0aClcclxuICAgICAgICAgICAgJC5wbG90KGNoYXJ0djIsIGRhdGF2Miwgb3B0aW9ucyk7XHJcblxyXG4gICAgICAgIHZhciBjaGFydHYzID0gJCgnLmNoYXJ0LXNwbGluZXYzJyk7XHJcbiAgICAgICAgaWYgKGNoYXJ0djMubGVuZ3RoKVxyXG4gICAgICAgICAgICAkLnBsb3QoY2hhcnR2MywgZGF0YXYzLCBvcHRpb25zKTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpO1xyXG5cclxuLy8gQ0hBUlQgQVJFQVxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG5cclxuICAgICQoaW5pdEZsb3RBcmVhKVxyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRGbG90QXJlYSgpIHtcclxuXHJcbiAgICAgICAgdmFyIGRhdGEgPSBbe1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiVW5pcXVlc1wiLFxyXG4gICAgICAgICAgICBcImNvbG9yXCI6IFwiI2FhZDg3NFwiLFxyXG4gICAgICAgICAgICBcImRhdGFcIjogW1xyXG4gICAgICAgICAgICAgICAgW1wiTWFyXCIsIDUwXSxcclxuICAgICAgICAgICAgICAgIFtcIkFwclwiLCA4NF0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXlcIiwgNTJdLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVuXCIsIDg4XSxcclxuICAgICAgICAgICAgICAgIFtcIkp1bFwiLCA2OV0sXHJcbiAgICAgICAgICAgICAgICBbXCJBdWdcIiwgOTJdLFxyXG4gICAgICAgICAgICAgICAgW1wiU2VwXCIsIDU4XVxyXG4gICAgICAgICAgICBdXHJcbiAgICAgICAgfSwge1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiUmVjdXJyZW50XCIsXHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjN2RjN2RmXCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiBbXHJcbiAgICAgICAgICAgICAgICBbXCJNYXJcIiwgMTNdLFxyXG4gICAgICAgICAgICAgICAgW1wiQXByXCIsIDQ0XSxcclxuICAgICAgICAgICAgICAgIFtcIk1heVwiLCA0NF0sXHJcbiAgICAgICAgICAgICAgICBbXCJKdW5cIiwgMjddLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVsXCIsIDM4XSxcclxuICAgICAgICAgICAgICAgIFtcIkF1Z1wiLCAxMV0sXHJcbiAgICAgICAgICAgICAgICBbXCJTZXBcIiwgMzldXHJcbiAgICAgICAgICAgIF1cclxuICAgICAgICB9XTtcclxuXHJcbiAgICAgICAgdmFyIG9wdGlvbnMgPSB7XHJcbiAgICAgICAgICAgIHNlcmllczoge1xyXG4gICAgICAgICAgICAgICAgbGluZXM6IHtcclxuICAgICAgICAgICAgICAgICAgICBzaG93OiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgIGZpbGw6IDAuOFxyXG4gICAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICAgIHBvaW50czoge1xyXG4gICAgICAgICAgICAgICAgICAgIHNob3c6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgcmFkaXVzOiA0XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGdyaWQ6IHtcclxuICAgICAgICAgICAgICAgIGJvcmRlckNvbG9yOiAnI2VlZScsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJXaWR0aDogMSxcclxuICAgICAgICAgICAgICAgIGhvdmVyYWJsZTogdHJ1ZSxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmY2ZjZmMnXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIHRvb2x0aXA6IHRydWUsXHJcbiAgICAgICAgICAgIHRvb2x0aXBPcHRzOiB7XHJcbiAgICAgICAgICAgICAgICBjb250ZW50OiBmdW5jdGlvbihsYWJlbCwgeCwgeSkgeyByZXR1cm4geCArICcgOiAnICsgeTsgfVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICB4YXhpczoge1xyXG4gICAgICAgICAgICAgICAgdGlja0NvbG9yOiAnI2ZjZmNmYycsXHJcbiAgICAgICAgICAgICAgICBtb2RlOiAnY2F0ZWdvcmllcydcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgeWF4aXM6IHtcclxuICAgICAgICAgICAgICAgIG1pbjogMCxcclxuICAgICAgICAgICAgICAgIHRpY2tDb2xvcjogJyNlZWUnLFxyXG4gICAgICAgICAgICAgICAgLy8gcG9zaXRpb246ICdyaWdodCcgb3IgJ2xlZnQnXHJcbiAgICAgICAgICAgICAgICB0aWNrRm9ybWF0dGVyOiBmdW5jdGlvbih2KSB7XHJcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHYgKyAnIHZpc2l0b3JzJztcclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgc2hhZG93U2l6ZTogMFxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBjaGFydCA9ICQoJy5jaGFydC1hcmVhJyk7XHJcbiAgICAgICAgaWYgKGNoYXJ0Lmxlbmd0aClcclxuICAgICAgICAgICAgJC5wbG90KGNoYXJ0LCBkYXRhLCBvcHRpb25zKTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpO1xyXG5cclxuLy8gQ0hBUlQgQkFSXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcblxyXG4gICAgJChpbml0RmxvdEJhcilcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0RmxvdEJhcigpIHtcclxuXHJcbiAgICAgICAgdmFyIGRhdGEgPSBbe1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiU2FsZXNcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiM5Y2QxNTlcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IFtcclxuICAgICAgICAgICAgICAgIFtcIkphblwiLCAyN10sXHJcbiAgICAgICAgICAgICAgICBbXCJGZWJcIiwgODJdLFxyXG4gICAgICAgICAgICAgICAgW1wiTWFyXCIsIDU2XSxcclxuICAgICAgICAgICAgICAgIFtcIkFwclwiLCAxNF0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXlcIiwgMjhdLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVuXCIsIDc3XSxcclxuICAgICAgICAgICAgICAgIFtcIkp1bFwiLCAyM10sXHJcbiAgICAgICAgICAgICAgICBbXCJBdWdcIiwgNDldLFxyXG4gICAgICAgICAgICAgICAgW1wiU2VwXCIsIDgxXSxcclxuICAgICAgICAgICAgICAgIFtcIk9jdFwiLCAyMF1cclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH1dO1xyXG5cclxuICAgICAgICB2YXIgb3B0aW9ucyA9IHtcclxuICAgICAgICAgICAgc2VyaWVzOiB7XHJcbiAgICAgICAgICAgICAgICBiYXJzOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxyXG4gICAgICAgICAgICAgICAgICAgIGxpbmVXaWR0aDogMCxcclxuICAgICAgICAgICAgICAgICAgICBzaG93OiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgIGJhcldpZHRoOiAwLjYsXHJcbiAgICAgICAgICAgICAgICAgICAgZmlsbDogMC45XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGdyaWQ6IHtcclxuICAgICAgICAgICAgICAgIGJvcmRlckNvbG9yOiAnI2VlZScsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJXaWR0aDogMSxcclxuICAgICAgICAgICAgICAgIGhvdmVyYWJsZTogdHJ1ZSxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmY2ZjZmMnXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIHRvb2x0aXA6IHRydWUsXHJcbiAgICAgICAgICAgIHRvb2x0aXBPcHRzOiB7XHJcbiAgICAgICAgICAgICAgICBjb250ZW50OiBmdW5jdGlvbihsYWJlbCwgeCwgeSkgeyByZXR1cm4geCArICcgOiAnICsgeTsgfVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICB4YXhpczoge1xyXG4gICAgICAgICAgICAgICAgdGlja0NvbG9yOiAnI2ZjZmNmYycsXHJcbiAgICAgICAgICAgICAgICBtb2RlOiAnY2F0ZWdvcmllcydcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgeWF4aXM6IHtcclxuICAgICAgICAgICAgICAgIC8vIHBvc2l0aW9uOiAncmlnaHQnIG9yICdsZWZ0J1xyXG4gICAgICAgICAgICAgICAgdGlja0NvbG9yOiAnI2VlZSdcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgc2hhZG93U2l6ZTogMFxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBjaGFydCA9ICQoJy5jaGFydC1iYXInKTtcclxuICAgICAgICBpZiAoY2hhcnQubGVuZ3RoKVxyXG4gICAgICAgICAgICAkLnBsb3QoY2hhcnQsIGRhdGEsIG9wdGlvbnMpO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7XHJcblxyXG5cclxuLy8gQ0hBUlQgQkFSIFNUQUNLRURcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuXHJcbiAgICAkKGluaXRGbG90QmFyU3RhY2tlZCk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdEZsb3RCYXJTdGFja2VkKCkge1xyXG5cclxuICAgICAgICB2YXIgZGF0YSA9IFt7XHJcbiAgICAgICAgICAgIFwibGFiZWxcIjogXCJUd2VldHNcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiM1MWJmZjJcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IFtcclxuICAgICAgICAgICAgICAgIFtcIkphblwiLCA1Nl0sXHJcbiAgICAgICAgICAgICAgICBbXCJGZWJcIiwgODFdLFxyXG4gICAgICAgICAgICAgICAgW1wiTWFyXCIsIDk3XSxcclxuICAgICAgICAgICAgICAgIFtcIkFwclwiLCA0NF0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXlcIiwgMjRdLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVuXCIsIDg1XSxcclxuICAgICAgICAgICAgICAgIFtcIkp1bFwiLCA5NF0sXHJcbiAgICAgICAgICAgICAgICBbXCJBdWdcIiwgNzhdLFxyXG4gICAgICAgICAgICAgICAgW1wiU2VwXCIsIDUyXSxcclxuICAgICAgICAgICAgICAgIFtcIk9jdFwiLCAxN10sXHJcbiAgICAgICAgICAgICAgICBbXCJOb3ZcIiwgOTBdLFxyXG4gICAgICAgICAgICAgICAgW1wiRGVjXCIsIDYyXVxyXG4gICAgICAgICAgICBdXHJcbiAgICAgICAgfSwge1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiTGlrZXNcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiM0YThlZjFcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IFtcclxuICAgICAgICAgICAgICAgIFtcIkphblwiLCA2OV0sXHJcbiAgICAgICAgICAgICAgICBbXCJGZWJcIiwgMTM1XSxcclxuICAgICAgICAgICAgICAgIFtcIk1hclwiLCAxNF0sXHJcbiAgICAgICAgICAgICAgICBbXCJBcHJcIiwgMTAwXSxcclxuICAgICAgICAgICAgICAgIFtcIk1heVwiLCAxMDBdLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVuXCIsIDYyXSxcclxuICAgICAgICAgICAgICAgIFtcIkp1bFwiLCAxMTVdLFxyXG4gICAgICAgICAgICAgICAgW1wiQXVnXCIsIDIyXSxcclxuICAgICAgICAgICAgICAgIFtcIlNlcFwiLCAxMDRdLFxyXG4gICAgICAgICAgICAgICAgW1wiT2N0XCIsIDEzMl0sXHJcbiAgICAgICAgICAgICAgICBbXCJOb3ZcIiwgNzJdLFxyXG4gICAgICAgICAgICAgICAgW1wiRGVjXCIsIDYxXVxyXG4gICAgICAgICAgICBdXHJcbiAgICAgICAgfSwge1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiKzFcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiNmMDY5M2FcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IFtcclxuICAgICAgICAgICAgICAgIFtcIkphblwiLCAyOV0sXHJcbiAgICAgICAgICAgICAgICBbXCJGZWJcIiwgMzZdLFxyXG4gICAgICAgICAgICAgICAgW1wiTWFyXCIsIDQ3XSxcclxuICAgICAgICAgICAgICAgIFtcIkFwclwiLCAyMV0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXlcIiwgNV0sXHJcbiAgICAgICAgICAgICAgICBbXCJKdW5cIiwgNDldLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVsXCIsIDM3XSxcclxuICAgICAgICAgICAgICAgIFtcIkF1Z1wiLCA0NF0sXHJcbiAgICAgICAgICAgICAgICBbXCJTZXBcIiwgMjhdLFxyXG4gICAgICAgICAgICAgICAgW1wiT2N0XCIsIDldLFxyXG4gICAgICAgICAgICAgICAgW1wiTm92XCIsIDEyXSxcclxuICAgICAgICAgICAgICAgIFtcIkRlY1wiLCAzNV1cclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH1dO1xyXG5cclxuICAgICAgICB2YXIgZGF0YXYyID0gW3tcclxuICAgICAgICAgICAgXCJsYWJlbFwiOiBcIlBlbmRpbmdcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiM5Mjg5Y2FcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IFtcclxuICAgICAgICAgICAgICAgIFtcIlBqMVwiLCA4Nl0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajJcIiwgMTM2XSxcclxuICAgICAgICAgICAgICAgIFtcIlBqM1wiLCA5N10sXHJcbiAgICAgICAgICAgICAgICBbXCJQajRcIiwgMTEwXSxcclxuICAgICAgICAgICAgICAgIFtcIlBqNVwiLCA2Ml0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajZcIiwgODVdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGo3XCIsIDExNV0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajhcIiwgNzhdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGo5XCIsIDEwNF0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajEwXCIsIDgyXSxcclxuICAgICAgICAgICAgICAgIFtcIlBqMTFcIiwgOTddLFxyXG4gICAgICAgICAgICAgICAgW1wiUGoxMlwiLCAxMTBdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGoxM1wiLCA2Ml1cclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgXCJsYWJlbFwiOiBcIkFzc2lnbmVkXCIsXHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjNzI2NmJhXCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiBbXHJcbiAgICAgICAgICAgICAgICBbXCJQajFcIiwgNDldLFxyXG4gICAgICAgICAgICAgICAgW1wiUGoyXCIsIDgxXSxcclxuICAgICAgICAgICAgICAgIFtcIlBqM1wiLCA0N10sXHJcbiAgICAgICAgICAgICAgICBbXCJQajRcIiwgNDRdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGo1XCIsIDEwMF0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajZcIiwgNDldLFxyXG4gICAgICAgICAgICAgICAgW1wiUGo3XCIsIDk0XSxcclxuICAgICAgICAgICAgICAgIFtcIlBqOFwiLCA0NF0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajlcIiwgNTJdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGoxMFwiLCAxN10sXHJcbiAgICAgICAgICAgICAgICBbXCJQajExXCIsIDQ3XSxcclxuICAgICAgICAgICAgICAgIFtcIlBqMTJcIiwgNDRdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGoxM1wiLCAxMDBdXHJcbiAgICAgICAgICAgIF1cclxuICAgICAgICB9LCB7XHJcbiAgICAgICAgICAgIFwibGFiZWxcIjogXCJDb21wbGV0ZWRcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiM1NjRhYTNcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IFtcclxuICAgICAgICAgICAgICAgIFtcIlBqMVwiLCAyOV0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajJcIiwgNTZdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGozXCIsIDE0XSxcclxuICAgICAgICAgICAgICAgIFtcIlBqNFwiLCAyMV0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajVcIiwgNV0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajZcIiwgMjRdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGo3XCIsIDM3XSxcclxuICAgICAgICAgICAgICAgIFtcIlBqOFwiLCAyMl0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajlcIiwgMjhdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGoxMFwiLCA5XSxcclxuICAgICAgICAgICAgICAgIFtcIlBqMTFcIiwgMTRdLFxyXG4gICAgICAgICAgICAgICAgW1wiUGoxMlwiLCAyMV0sXHJcbiAgICAgICAgICAgICAgICBbXCJQajEzXCIsIDVdXHJcbiAgICAgICAgICAgIF1cclxuICAgICAgICB9XTtcclxuXHJcbiAgICAgICAgdmFyIG9wdGlvbnMgPSB7XHJcbiAgICAgICAgICAgIHNlcmllczoge1xyXG4gICAgICAgICAgICAgICAgc3RhY2s6IHRydWUsXHJcbiAgICAgICAgICAgICAgICBiYXJzOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxyXG4gICAgICAgICAgICAgICAgICAgIGxpbmVXaWR0aDogMCxcclxuICAgICAgICAgICAgICAgICAgICBzaG93OiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgIGJhcldpZHRoOiAwLjYsXHJcbiAgICAgICAgICAgICAgICAgICAgZmlsbDogMC45XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGdyaWQ6IHtcclxuICAgICAgICAgICAgICAgIGJvcmRlckNvbG9yOiAnI2VlZScsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJXaWR0aDogMSxcclxuICAgICAgICAgICAgICAgIGhvdmVyYWJsZTogdHJ1ZSxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmY2ZjZmMnXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIHRvb2x0aXA6IHRydWUsXHJcbiAgICAgICAgICAgIHRvb2x0aXBPcHRzOiB7XHJcbiAgICAgICAgICAgICAgICBjb250ZW50OiBmdW5jdGlvbihsYWJlbCwgeCwgeSkgeyByZXR1cm4geCArICcgOiAnICsgeTsgfVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICB4YXhpczoge1xyXG4gICAgICAgICAgICAgICAgdGlja0NvbG9yOiAnI2ZjZmNmYycsXHJcbiAgICAgICAgICAgICAgICBtb2RlOiAnY2F0ZWdvcmllcydcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgeWF4aXM6IHtcclxuICAgICAgICAgICAgICAgIC8vIHBvc2l0aW9uOiAncmlnaHQnIG9yICdsZWZ0J1xyXG4gICAgICAgICAgICAgICAgdGlja0NvbG9yOiAnI2VlZSdcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgc2hhZG93U2l6ZTogMFxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBjaGFydCA9ICQoJy5jaGFydC1iYXItc3RhY2tlZCcpO1xyXG4gICAgICAgIGlmIChjaGFydC5sZW5ndGgpXHJcbiAgICAgICAgICAgICQucGxvdChjaGFydCwgZGF0YSwgb3B0aW9ucyk7XHJcblxyXG4gICAgICAgIHZhciBjaGFydHYyID0gJCgnLmNoYXJ0LWJhci1zdGFja2VkdjInKTtcclxuICAgICAgICBpZiAoY2hhcnR2Mi5sZW5ndGgpXHJcbiAgICAgICAgICAgICQucGxvdChjaGFydHYyLCBkYXRhdjIsIG9wdGlvbnMpO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7XHJcblxyXG4vLyBDSEFSVCBET05VVFxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG5cclxuICAgICQoaW5pdEZsb3REb251dCk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdEZsb3REb251dCgpIHtcclxuXHJcbiAgICAgICAgdmFyIGRhdGEgPSBbe1xyXG4gICAgICAgICAgICBcImNvbG9yXCI6IFwiIzM5QzU1OFwiLFxyXG4gICAgICAgICAgICBcImRhdGFcIjogNjAsXHJcbiAgICAgICAgICAgIFwibGFiZWxcIjogXCJDb2ZmZWVcIlxyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiMwMGI0ZmZcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IDkwLFxyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiQ1NTXCJcclxuICAgICAgICB9LCB7XHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjRkZCRTQxXCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiA1MCxcclxuICAgICAgICAgICAgXCJsYWJlbFwiOiBcIkxFU1NcIlxyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiNmZjNlNDNcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IDgwLFxyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiSmFkZVwiXHJcbiAgICAgICAgfSwge1xyXG4gICAgICAgICAgICBcImNvbG9yXCI6IFwiIzkzN2ZjN1wiLFxyXG4gICAgICAgICAgICBcImRhdGFcIjogMTE2LFxyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiQW5ndWxhckpTXCJcclxuICAgICAgICB9XTtcclxuXHJcbiAgICAgICAgdmFyIG9wdGlvbnMgPSB7XHJcbiAgICAgICAgICAgIHNlcmllczoge1xyXG4gICAgICAgICAgICAgICAgcGllOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgc2hvdzogdHJ1ZSxcclxuICAgICAgICAgICAgICAgICAgICBpbm5lclJhZGl1czogMC41IC8vIFRoaXMgbWFrZXMgdGhlIGRvbnV0IHNoYXBlXHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9O1xyXG5cclxuICAgICAgICB2YXIgY2hhcnQgPSAkKCcuY2hhcnQtZG9udXQnKTtcclxuICAgICAgICBpZiAoY2hhcnQubGVuZ3RoKVxyXG4gICAgICAgICAgICAkLnBsb3QoY2hhcnQsIGRhdGEsIG9wdGlvbnMpO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7XHJcblxyXG4vLyBDSEFSVCBMSU5FXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcblxyXG4gICAgJChpbml0RmxvdExpbmUpXHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdEZsb3RMaW5lKCkge1xyXG5cclxuICAgICAgICB2YXIgZGF0YSA9IFt7XHJcbiAgICAgICAgICAgIFwibGFiZWxcIjogXCJDb21wbGV0ZVwiLFxyXG4gICAgICAgICAgICBcImNvbG9yXCI6IFwiIzVhYjFlZlwiLFxyXG4gICAgICAgICAgICBcImRhdGFcIjogW1xyXG4gICAgICAgICAgICAgICAgW1wiSmFuXCIsIDE4OF0sXHJcbiAgICAgICAgICAgICAgICBbXCJGZWJcIiwgMTgzXSxcclxuICAgICAgICAgICAgICAgIFtcIk1hclwiLCAxODVdLFxyXG4gICAgICAgICAgICAgICAgW1wiQXByXCIsIDE5OV0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXlcIiwgMTkwXSxcclxuICAgICAgICAgICAgICAgIFtcIkp1blwiLCAxOTRdLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVsXCIsIDE5NF0sXHJcbiAgICAgICAgICAgICAgICBbXCJBdWdcIiwgMTg0XSxcclxuICAgICAgICAgICAgICAgIFtcIlNlcFwiLCA3NF1cclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgXCJsYWJlbFwiOiBcIkluIFByb2dyZXNzXCIsXHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjZjU5OTRlXCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiBbXHJcbiAgICAgICAgICAgICAgICBbXCJKYW5cIiwgMTUzXSxcclxuICAgICAgICAgICAgICAgIFtcIkZlYlwiLCAxMTZdLFxyXG4gICAgICAgICAgICAgICAgW1wiTWFyXCIsIDEzNl0sXHJcbiAgICAgICAgICAgICAgICBbXCJBcHJcIiwgMTE5XSxcclxuICAgICAgICAgICAgICAgIFtcIk1heVwiLCAxNDhdLFxyXG4gICAgICAgICAgICAgICAgW1wiSnVuXCIsIDEzM10sXHJcbiAgICAgICAgICAgICAgICBbXCJKdWxcIiwgMTE4XSxcclxuICAgICAgICAgICAgICAgIFtcIkF1Z1wiLCAxNjFdLFxyXG4gICAgICAgICAgICAgICAgW1wiU2VwXCIsIDU5XVxyXG4gICAgICAgICAgICBdXHJcbiAgICAgICAgfSwge1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiQ2FuY2VsbGVkXCIsXHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjZDg3YTgwXCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiBbXHJcbiAgICAgICAgICAgICAgICBbXCJKYW5cIiwgMTExXSxcclxuICAgICAgICAgICAgICAgIFtcIkZlYlwiLCA5N10sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXJcIiwgOTNdLFxyXG4gICAgICAgICAgICAgICAgW1wiQXByXCIsIDExMF0sXHJcbiAgICAgICAgICAgICAgICBbXCJNYXlcIiwgMTAyXSxcclxuICAgICAgICAgICAgICAgIFtcIkp1blwiLCA5M10sXHJcbiAgICAgICAgICAgICAgICBbXCJKdWxcIiwgOTJdLFxyXG4gICAgICAgICAgICAgICAgW1wiQXVnXCIsIDkyXSxcclxuICAgICAgICAgICAgICAgIFtcIlNlcFwiLCA0NF1cclxuICAgICAgICAgICAgXVxyXG4gICAgICAgIH1dO1xyXG5cclxuICAgICAgICB2YXIgb3B0aW9ucyA9IHtcclxuICAgICAgICAgICAgc2VyaWVzOiB7XHJcbiAgICAgICAgICAgICAgICBsaW5lczoge1xyXG4gICAgICAgICAgICAgICAgICAgIHNob3c6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgZmlsbDogMC4wMVxyXG4gICAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICAgIHBvaW50czoge1xyXG4gICAgICAgICAgICAgICAgICAgIHNob3c6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgcmFkaXVzOiA0XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGdyaWQ6IHtcclxuICAgICAgICAgICAgICAgIGJvcmRlckNvbG9yOiAnI2VlZScsXHJcbiAgICAgICAgICAgICAgICBib3JkZXJXaWR0aDogMSxcclxuICAgICAgICAgICAgICAgIGhvdmVyYWJsZTogdHJ1ZSxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmY2ZjZmMnXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIHRvb2x0aXA6IHRydWUsXHJcbiAgICAgICAgICAgIHRvb2x0aXBPcHRzOiB7XHJcbiAgICAgICAgICAgICAgICBjb250ZW50OiBmdW5jdGlvbihsYWJlbCwgeCwgeSkgeyByZXR1cm4geCArICcgOiAnICsgeTsgfVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICB4YXhpczoge1xyXG4gICAgICAgICAgICAgICAgdGlja0NvbG9yOiAnI2VlZScsXHJcbiAgICAgICAgICAgICAgICBtb2RlOiAnY2F0ZWdvcmllcydcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgeWF4aXM6IHtcclxuICAgICAgICAgICAgICAgIC8vIHBvc2l0aW9uOiAncmlnaHQnIG9yICdsZWZ0J1xyXG4gICAgICAgICAgICAgICAgdGlja0NvbG9yOiAnI2VlZSdcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgc2hhZG93U2l6ZTogMFxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBjaGFydCA9ICQoJy5jaGFydC1saW5lJyk7XHJcbiAgICAgICAgaWYgKGNoYXJ0Lmxlbmd0aClcclxuICAgICAgICAgICAgJC5wbG90KGNoYXJ0LCBkYXRhLCBvcHRpb25zKTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpO1xyXG5cclxuXHJcbi8vIENIQVJUIFBJRVxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG5cclxuICAgICQoaW5pdEZsb3RQaWUpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRGbG90UGllKCkge1xyXG5cclxuICAgICAgICB2YXIgZGF0YSA9IFt7XHJcbiAgICAgICAgICAgIFwibGFiZWxcIjogXCJqUXVlcnlcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiM0YWNhYjRcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IDMwXHJcbiAgICAgICAgfSwge1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiQ1NTXCIsXHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjZmZlYTg4XCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiA0MFxyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgXCJsYWJlbFwiOiBcIkxFU1NcIixcclxuICAgICAgICAgICAgXCJjb2xvclwiOiBcIiNmZjgxNTNcIixcclxuICAgICAgICAgICAgXCJkYXRhXCI6IDkwXHJcbiAgICAgICAgfSwge1xyXG4gICAgICAgICAgICBcImxhYmVsXCI6IFwiU0FTU1wiLFxyXG4gICAgICAgICAgICBcImNvbG9yXCI6IFwiIzg3OGJiNlwiLFxyXG4gICAgICAgICAgICBcImRhdGFcIjogNzVcclxuICAgICAgICB9LCB7XHJcbiAgICAgICAgICAgIFwibGFiZWxcIjogXCJKYWRlXCIsXHJcbiAgICAgICAgICAgIFwiY29sb3JcIjogXCIjYjJkNzY3XCIsXHJcbiAgICAgICAgICAgIFwiZGF0YVwiOiAxMjBcclxuICAgICAgICB9XTtcclxuXHJcbiAgICAgICAgdmFyIG9wdGlvbnMgPSB7XHJcbiAgICAgICAgICAgIHNlcmllczoge1xyXG4gICAgICAgICAgICAgICAgcGllOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgc2hvdzogdHJ1ZSxcclxuICAgICAgICAgICAgICAgICAgICBpbm5lclJhZGl1czogMCxcclxuICAgICAgICAgICAgICAgICAgICBsYWJlbDoge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBzaG93OiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICByYWRpdXM6IDAuOCxcclxuICAgICAgICAgICAgICAgICAgICAgICAgZm9ybWF0dGVyOiBmdW5jdGlvbihsYWJlbCwgc2VyaWVzKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gJzxkaXYgY2xhc3M9XCJmbG90LXBpZS1sYWJlbFwiPicgK1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIC8vbGFiZWwgKyAnIDogJyArXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgTWF0aC5yb3VuZChzZXJpZXMucGVyY2VudCkgK1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICclPC9kaXY+JztcclxuICAgICAgICAgICAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgYmFja2dyb3VuZDoge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgb3BhY2l0eTogMC44LFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29sb3I6ICcjMjIyJ1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfTtcclxuXHJcbiAgICAgICAgdmFyIGNoYXJ0ID0gJCgnLmNoYXJ0LXBpZScpO1xyXG4gICAgICAgIGlmIChjaGFydC5sZW5ndGgpXHJcbiAgICAgICAgICAgICQucGxvdChjaGFydCwgZGF0YSwgb3B0aW9ucyk7XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBNb3JyaXNcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRNb3JyaXMpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRNb3JyaXMoKSB7XHJcblxyXG4gICAgICAgIGlmICh0eXBlb2YgTW9ycmlzID09PSAndW5kZWZpbmVkJykgcmV0dXJuO1xyXG5cclxuICAgICAgICB2YXIgY2hhcnRkYXRhID0gW1xyXG4gICAgICAgICAgICB7IHk6IFwiMjAwNlwiLCBhOiAxMDAsIGI6IDkwIH0sXHJcbiAgICAgICAgICAgIHsgeTogXCIyMDA3XCIsIGE6IDc1LCBiOiA2NSB9LFxyXG4gICAgICAgICAgICB7IHk6IFwiMjAwOFwiLCBhOiA1MCwgYjogNDAgfSxcclxuICAgICAgICAgICAgeyB5OiBcIjIwMDlcIiwgYTogNzUsIGI6IDY1IH0sXHJcbiAgICAgICAgICAgIHsgeTogXCIyMDEwXCIsIGE6IDUwLCBiOiA0MCB9LFxyXG4gICAgICAgICAgICB7IHk6IFwiMjAxMVwiLCBhOiA3NSwgYjogNjUgfSxcclxuICAgICAgICAgICAgeyB5OiBcIjIwMTJcIiwgYTogMTAwLCBiOiA5MCB9XHJcbiAgICAgICAgXTtcclxuXHJcbiAgICAgICAgdmFyIGRvbnV0ZGF0YSA9IFtcclxuICAgICAgICAgICAgeyBsYWJlbDogXCJEb3dubG9hZCBTYWxlc1wiLCB2YWx1ZTogMTIgfSxcclxuICAgICAgICAgICAgeyBsYWJlbDogXCJJbi1TdG9yZSBTYWxlc1wiLCB2YWx1ZTogMzAgfSxcclxuICAgICAgICAgICAgeyBsYWJlbDogXCJNYWlsLU9yZGVyIFNhbGVzXCIsIHZhbHVlOiAyMCB9XHJcbiAgICAgICAgXTtcclxuXHJcbiAgICAgICAgLy8gTGluZSBDaGFydFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgIG5ldyBNb3JyaXMuTGluZSh7XHJcbiAgICAgICAgICAgIGVsZW1lbnQ6ICdtb3JyaXMtbGluZScsXHJcbiAgICAgICAgICAgIGRhdGE6IGNoYXJ0ZGF0YSxcclxuICAgICAgICAgICAgeGtleTogJ3knLFxyXG4gICAgICAgICAgICB5a2V5czogW1wiYVwiLCBcImJcIl0sXHJcbiAgICAgICAgICAgIGxhYmVsczogW1wiU2VyaWUgQVwiLCBcIlNlcmllIEJcIl0sXHJcbiAgICAgICAgICAgIGxpbmVDb2xvcnM6IFtcIiMzMUMwQkVcIiwgXCIjN2E5MmEzXCJdLFxyXG4gICAgICAgICAgICByZXNpemU6IHRydWVcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgLy8gRG9udXQgQ2hhcnRcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gICAgICAgIG5ldyBNb3JyaXMuRG9udXQoe1xyXG4gICAgICAgICAgICBlbGVtZW50OiAnbW9ycmlzLWRvbnV0JyxcclxuICAgICAgICAgICAgZGF0YTogZG9udXRkYXRhLFxyXG4gICAgICAgICAgICBjb2xvcnM6IFsnI2YwNTA1MCcsICcjZmFkNzMyJywgJyNmZjkwMmInXSxcclxuICAgICAgICAgICAgcmVzaXplOiB0cnVlXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIEJhciBDaGFydFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAgICAgICAgbmV3IE1vcnJpcy5CYXIoe1xyXG4gICAgICAgICAgICBlbGVtZW50OiAnbW9ycmlzLWJhcicsXHJcbiAgICAgICAgICAgIGRhdGE6IGNoYXJ0ZGF0YSxcclxuICAgICAgICAgICAgeGtleTogJ3knLFxyXG4gICAgICAgICAgICB5a2V5czogW1wiYVwiLCBcImJcIl0sXHJcbiAgICAgICAgICAgIGxhYmVsczogW1wiU2VyaWVzIEFcIiwgXCJTZXJpZXMgQlwiXSxcclxuICAgICAgICAgICAgeExhYmVsTWFyZ2luOiAyLFxyXG4gICAgICAgICAgICBiYXJDb2xvcnM6IFsnIzIzYjdlNScsICcjZjA1MDUwJ10sXHJcbiAgICAgICAgICAgIHJlc2l6ZTogdHJ1ZVxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAvLyBBcmVhIENoYXJ0XHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICAgICAgICBuZXcgTW9ycmlzLkFyZWEoe1xyXG4gICAgICAgICAgICBlbGVtZW50OiAnbW9ycmlzLWFyZWEnLFxyXG4gICAgICAgICAgICBkYXRhOiBjaGFydGRhdGEsXHJcbiAgICAgICAgICAgIHhrZXk6ICd5JyxcclxuICAgICAgICAgICAgeWtleXM6IFtcImFcIiwgXCJiXCJdLFxyXG4gICAgICAgICAgICBsYWJlbHM6IFtcIlNlcmllIEFcIiwgXCJTZXJpZSBCXCJdLFxyXG4gICAgICAgICAgICBsaW5lQ29sb3JzOiBbJyM3MjY2YmEnLCAnIzIzYjdlNSddLFxyXG4gICAgICAgICAgICByZXNpemU6IHRydWVcclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFJpY2tzaGF3XHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0TW9ycmlzKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0TW9ycmlzKCkge1xyXG5cclxuICAgICAgICBpZiAodHlwZW9mIFJpY2tzaGF3ID09PSAndW5kZWZpbmVkJykgcmV0dXJuO1xyXG5cclxuICAgICAgICB2YXIgc2VyaWVzRGF0YSA9IFtcclxuICAgICAgICAgICAgW10sXHJcbiAgICAgICAgICAgIFtdLFxyXG4gICAgICAgICAgICBbXVxyXG4gICAgICAgIF07XHJcbiAgICAgICAgdmFyIHJhbmRvbSA9IG5ldyBSaWNrc2hhdy5GaXh0dXJlcy5SYW5kb21EYXRhKDE1MCk7XHJcblxyXG4gICAgICAgIGZvciAodmFyIGkgPSAwOyBpIDwgMTUwOyBpKyspIHtcclxuICAgICAgICAgICAgcmFuZG9tLmFkZERhdGEoc2VyaWVzRGF0YSk7XHJcbiAgICAgICAgfVxyXG5cclxuICAgICAgICB2YXIgc2VyaWVzMSA9IFt7XHJcbiAgICAgICAgICAgIGNvbG9yOiBcIiNjMDUwMjBcIixcclxuICAgICAgICAgICAgZGF0YTogc2VyaWVzRGF0YVswXSxcclxuICAgICAgICAgICAgbmFtZTogJ05ldyBZb3JrJ1xyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgY29sb3I6IFwiIzMwYzAyMFwiLFxyXG4gICAgICAgICAgICBkYXRhOiBzZXJpZXNEYXRhWzFdLFxyXG4gICAgICAgICAgICBuYW1lOiAnTG9uZG9uJ1xyXG4gICAgICAgIH0sIHtcclxuICAgICAgICAgICAgY29sb3I6IFwiIzYwNjBjMFwiLFxyXG4gICAgICAgICAgICBkYXRhOiBzZXJpZXNEYXRhWzJdLFxyXG4gICAgICAgICAgICBuYW1lOiAnVG9reW8nXHJcbiAgICAgICAgfV07XHJcblxyXG4gICAgICAgIHZhciBncmFwaDEgPSBuZXcgUmlja3NoYXcuR3JhcGgoe1xyXG4gICAgICAgICAgICBlbGVtZW50OiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKFwiI3JpY2tzaGF3MVwiKSxcclxuICAgICAgICAgICAgc2VyaWVzOiBzZXJpZXMxLFxyXG4gICAgICAgICAgICByZW5kZXJlcjogJ2FyZWEnXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIGdyYXBoMS5yZW5kZXIoKTtcclxuXHJcblxyXG4gICAgICAgIC8vIEdyYXBoIDJcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuICAgICAgICB2YXIgZ3JhcGgyID0gbmV3IFJpY2tzaGF3LkdyYXBoKHtcclxuICAgICAgICAgICAgZWxlbWVudDogZG9jdW1lbnQucXVlcnlTZWxlY3RvcihcIiNyaWNrc2hhdzJcIiksXHJcbiAgICAgICAgICAgIHJlbmRlcmVyOiAnYXJlYScsXHJcbiAgICAgICAgICAgIHN0cm9rZTogdHJ1ZSxcclxuICAgICAgICAgICAgc2VyaWVzOiBbe1xyXG4gICAgICAgICAgICAgICAgZGF0YTogW3sgeDogMCwgeTogNDAgfSwgeyB4OiAxLCB5OiA0OSB9LCB7IHg6IDIsIHk6IDM4IH0sIHsgeDogMywgeTogMzAgfSwgeyB4OiA0LCB5OiAzMiB9XSxcclxuICAgICAgICAgICAgICAgIGNvbG9yOiAnI2YwNTA1MCdcclxuICAgICAgICAgICAgfSwge1xyXG4gICAgICAgICAgICAgICAgZGF0YTogW3sgeDogMCwgeTogNDAgfSwgeyB4OiAxLCB5OiA0OSB9LCB7IHg6IDIsIHk6IDM4IH0sIHsgeDogMywgeTogMzAgfSwgeyB4OiA0LCB5OiAzMiB9XSxcclxuICAgICAgICAgICAgICAgIGNvbG9yOiAnI2ZhZDczMidcclxuICAgICAgICAgICAgfV1cclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgZ3JhcGgyLnJlbmRlcigpO1xyXG5cclxuICAgICAgICAvLyBHcmFwaCAzXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4gICAgICAgIHZhciBncmFwaDMgPSBuZXcgUmlja3NoYXcuR3JhcGgoe1xyXG4gICAgICAgICAgICBlbGVtZW50OiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKFwiI3JpY2tzaGF3M1wiKSxcclxuICAgICAgICAgICAgcmVuZGVyZXI6ICdsaW5lJyxcclxuICAgICAgICAgICAgc2VyaWVzOiBbe1xyXG4gICAgICAgICAgICAgICAgZGF0YTogW3sgeDogMCwgeTogNDAgfSwgeyB4OiAxLCB5OiA0OSB9LCB7IHg6IDIsIHk6IDM4IH0sIHsgeDogMywgeTogMzAgfSwgeyB4OiA0LCB5OiAzMiB9XSxcclxuICAgICAgICAgICAgICAgIGNvbG9yOiAnIzcyNjZiYSdcclxuICAgICAgICAgICAgfSwge1xyXG4gICAgICAgICAgICAgICAgZGF0YTogW3sgeDogMCwgeTogMjAgfSwgeyB4OiAxLCB5OiAyNCB9LCB7IHg6IDIsIHk6IDE5IH0sIHsgeDogMywgeTogMTUgfSwgeyB4OiA0LCB5OiAxNiB9XSxcclxuICAgICAgICAgICAgICAgIGNvbG9yOiAnIzIzYjdlNSdcclxuICAgICAgICAgICAgfV1cclxuICAgICAgICB9KTtcclxuICAgICAgICBncmFwaDMucmVuZGVyKCk7XHJcblxyXG5cclxuICAgICAgICAvLyBHcmFwaCA0XHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4gICAgICAgIHZhciBncmFwaDQgPSBuZXcgUmlja3NoYXcuR3JhcGgoe1xyXG4gICAgICAgICAgICBlbGVtZW50OiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKFwiI3JpY2tzaGF3NFwiKSxcclxuICAgICAgICAgICAgcmVuZGVyZXI6ICdiYXInLFxyXG4gICAgICAgICAgICBzZXJpZXM6IFt7XHJcbiAgICAgICAgICAgICAgICBkYXRhOiBbeyB4OiAwLCB5OiA0MCB9LCB7IHg6IDEsIHk6IDQ5IH0sIHsgeDogMiwgeTogMzggfSwgeyB4OiAzLCB5OiAzMCB9LCB7IHg6IDQsIHk6IDMyIH1dLFxyXG4gICAgICAgICAgICAgICAgY29sb3I6ICcjZmFkNzMyJ1xyXG4gICAgICAgICAgICB9LCB7XHJcbiAgICAgICAgICAgICAgICBkYXRhOiBbeyB4OiAwLCB5OiAyMCB9LCB7IHg6IDEsIHk6IDI0IH0sIHsgeDogMiwgeTogMTkgfSwgeyB4OiAzLCB5OiAxNSB9LCB7IHg6IDQsIHk6IDE2IH1dLFxyXG4gICAgICAgICAgICAgICAgY29sb3I6ICcjZmY5MDJiJ1xyXG5cclxuICAgICAgICAgICAgfV1cclxuICAgICAgICB9KTtcclxuICAgICAgICBncmFwaDQucmVuZGVyKCk7XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBTUEFSS0xJTkVcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRTcGFya2xpbmUpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRTcGFya2xpbmUoKSB7XHJcblxyXG4gICAgICAgICQoJ1tkYXRhLXNwYXJrbGluZV0nKS5lYWNoKGluaXRTcGFya0xpbmUpO1xyXG5cclxuICAgICAgICBmdW5jdGlvbiBpbml0U3BhcmtMaW5lKCkge1xyXG4gICAgICAgICAgICB2YXIgJGVsZW1lbnQgPSAkKHRoaXMpLFxyXG4gICAgICAgICAgICAgICAgb3B0aW9ucyA9ICRlbGVtZW50LmRhdGEoKSxcclxuICAgICAgICAgICAgICAgIHZhbHVlcyA9IG9wdGlvbnMudmFsdWVzICYmIG9wdGlvbnMudmFsdWVzLnNwbGl0KCcsJyk7XHJcblxyXG4gICAgICAgICAgICBvcHRpb25zLnR5cGUgPSBvcHRpb25zLnR5cGUgfHwgJ2Jhcic7IC8vIGRlZmF1bHQgY2hhcnQgaXMgYmFyXHJcbiAgICAgICAgICAgIG9wdGlvbnMuZGlzYWJsZUhpZGRlbkNoZWNrID0gdHJ1ZTtcclxuXHJcbiAgICAgICAgICAgICRlbGVtZW50LnNwYXJrbGluZSh2YWx1ZXMsIG9wdGlvbnMpO1xyXG5cclxuICAgICAgICAgICAgaWYgKG9wdGlvbnMucmVzaXplKSB7XHJcbiAgICAgICAgICAgICAgICAkKHdpbmRvdykucmVzaXplKGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgICAgICRlbGVtZW50LnNwYXJrbGluZSh2YWx1ZXMsIG9wdGlvbnMpO1xyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9XHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFN0YXJ0IEJvb3RzdHJhcCBKU1xyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdEJvb3RzdHJhcCk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdEJvb3RzdHJhcCgpIHtcclxuXHJcbiAgICAgICAgLy8gbmVjZXNzYXJ5IGNoZWNrIGF0IGxlYXN0IHRpbCBCUyBkb2Vzbid0IHJlcXVpcmUgalF1ZXJ5XHJcbiAgICAgICAgaWYgKCEkLmZuIHx8ICEkLmZuLnRvb2x0aXAgfHwgISQuZm4ucG9wb3ZlcikgcmV0dXJuO1xyXG5cclxuICAgICAgICAvLyBQT1BPVkVSXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgJCgnW2RhdGEtdG9nZ2xlPVwicG9wb3ZlclwiXScpLnBvcG92ZXIoKTtcclxuXHJcbiAgICAgICAgLy8gVE9PTFRJUFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgICQoJ1tkYXRhLXRvZ2dsZT1cInRvb2x0aXBcIl0nKS50b29sdGlwKHtcclxuICAgICAgICAgICAgY29udGFpbmVyOiAnYm9keSdcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgLy8gRFJPUERPV04gSU5QVVRTXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICAgICAgICAkKCcuZHJvcGRvd24gaW5wdXQnKS5vbignY2xpY2sgZm9jdXMnLCBmdW5jdGlvbihldmVudCkge1xyXG4gICAgICAgICAgICBldmVudC5zdG9wUHJvcGFnYXRpb24oKTtcclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIE1vZHVsZTogY2FyZC10b29sc1xyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdENhcmREaXNtaXNzKTtcclxuICAgICQoaW5pdENhcmRDb2xsYXBzZSk7XHJcbiAgICAkKGluaXRDYXJkUmVmcmVzaCk7XHJcblxyXG5cclxuICAgIC8qKlxyXG4gICAgICogSGVscGVyIGZ1bmN0aW9uIHRvIGZpbmQgdGhlIGNsb3Nlc3RcclxuICAgICAqIGFzY2VuZGluZyAuY2FyZCBlbGVtZW50XHJcbiAgICAgKi9cclxuICAgIGZ1bmN0aW9uIGdldENhcmRQYXJlbnQoaXRlbSkge1xyXG4gICAgICAgIHZhciBlbCA9IGl0ZW0ucGFyZW50RWxlbWVudDtcclxuICAgICAgICB3aGlsZSAoZWwgJiYgIWVsLmNsYXNzTGlzdC5jb250YWlucygnY2FyZCcpKVxyXG4gICAgICAgICAgICBlbCA9IGVsLnBhcmVudEVsZW1lbnRcclxuICAgICAgICByZXR1cm4gZWxcclxuICAgIH1cclxuICAgIC8qKlxyXG4gICAgICogSGVscGVyIHRvIHRyaWdnZXIgY3VzdG9tIGV2ZW50XHJcbiAgICAgKi9cclxuICAgIGZ1bmN0aW9uIHRyaWdnZXJFdmVudCh0eXBlLCBpdGVtLCBkYXRhKSB7XHJcbiAgICAgICAgdmFyIGV2O1xyXG4gICAgICAgIGlmICh0eXBlb2YgQ3VzdG9tRXZlbnQgPT09ICdmdW5jdGlvbicpIHtcclxuICAgICAgICAgICAgZXYgPSBuZXcgQ3VzdG9tRXZlbnQodHlwZSwgeyBkZXRhaWw6IGRhdGEgfSk7XHJcbiAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgZXYgPSBkb2N1bWVudC5jcmVhdGVFdmVudCgnQ3VzdG9tRXZlbnQnKTtcclxuICAgICAgICAgICAgZXYuaW5pdEN1c3RvbUV2ZW50KHR5cGUsIHRydWUsIGZhbHNlLCBkYXRhKTtcclxuICAgICAgICB9XHJcbiAgICAgICAgaXRlbS5kaXNwYXRjaEV2ZW50KGV2KTtcclxuICAgIH1cclxuXHJcbiAgICAvKipcclxuICAgICAqIERpc21pc3MgY2FyZHNcclxuICAgICAqIFtkYXRhLXRvb2w9XCJjYXJkLWRpc21pc3NcIl1cclxuICAgICAqL1xyXG4gICAgZnVuY3Rpb24gaW5pdENhcmREaXNtaXNzKCkge1xyXG4gICAgICAgIHZhciBjYXJkdG9vbFNlbGVjdG9yID0gJ1tkYXRhLXRvb2w9XCJjYXJkLWRpc21pc3NcIl0nXHJcblxyXG4gICAgICAgIHZhciBjYXJkTGlzdCA9IFtdLnNsaWNlLmNhbGwoZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChjYXJkdG9vbFNlbGVjdG9yKSlcclxuXHJcbiAgICAgICAgY2FyZExpc3QuZm9yRWFjaChmdW5jdGlvbihpdGVtKSB7XHJcbiAgICAgICAgICAgIG5ldyBDYXJkRGlzbWlzcyhpdGVtKTtcclxuICAgICAgICB9KVxyXG5cclxuICAgICAgICBmdW5jdGlvbiBDYXJkRGlzbWlzcyhpdGVtKSB7XHJcbiAgICAgICAgICAgIHZhciBFVkVOVF9SRU1PVkUgPSAnY2FyZC5yZW1vdmUnO1xyXG4gICAgICAgICAgICB2YXIgRVZFTlRfUkVNT1ZFRCA9ICdjYXJkLnJlbW92ZWQnO1xyXG5cclxuICAgICAgICAgICAgdGhpcy5pdGVtID0gaXRlbTtcclxuICAgICAgICAgICAgdGhpcy5jYXJkUGFyZW50ID0gZ2V0Q2FyZFBhcmVudCh0aGlzLml0ZW0pO1xyXG4gICAgICAgICAgICB0aGlzLnJlbW92aW5nID0gZmFsc2U7IC8vIHByZXZlbnRzIGRvdWJsZSBleGVjdXRpb25cclxuXHJcbiAgICAgICAgICAgIHRoaXMuY2xpY2tIYW5kbGVyID0gZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICAgICAgaWYgKHRoaXMucmVtb3ZpbmcpIHJldHVybjtcclxuICAgICAgICAgICAgICAgIHRoaXMucmVtb3ZpbmcgPSB0cnVlO1xyXG4gICAgICAgICAgICAgICAgLy8gcGFzcyBjYWxsYmFja3MgdmlhIGV2ZW50LmRldGFpbCB0byBjb25maXJtL2NhbmNlbCB0aGUgcmVtb3ZhbFxyXG4gICAgICAgICAgICAgICAgdHJpZ2dlckV2ZW50KEVWRU5UX1JFTU9WRSwgdGhpcy5jYXJkUGFyZW50LCB7XHJcbiAgICAgICAgICAgICAgICAgICAgY29uZmlybTogdGhpcy5jb25maXJtLmJpbmQodGhpcyksXHJcbiAgICAgICAgICAgICAgICAgICAgY2FuY2VsOiB0aGlzLmNhbmNlbC5iaW5kKHRoaXMpXHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB0aGlzLmNvbmZpcm0gPSBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgICAgIHRoaXMuYW5pbWF0ZSh0aGlzLmNhcmRQYXJlbnQsIGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgICAgIHRyaWdnZXJFdmVudChFVkVOVF9SRU1PVkVELCB0aGlzLmNhcmRQYXJlbnQpO1xyXG4gICAgICAgICAgICAgICAgICAgIHRoaXMucmVtb3ZlKHRoaXMuY2FyZFBhcmVudCk7XHJcbiAgICAgICAgICAgICAgICB9KVxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIHRoaXMuY2FuY2VsID0gZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICB0aGlzLnJlbW92aW5nID0gZmFsc2U7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgdGhpcy5hbmltYXRlID0gZnVuY3Rpb24oaXRlbSwgY2IpIHtcclxuICAgICAgICAgICAgICAgIGlmICgnb25hbmltYXRpb25lbmQnIGluIHdpbmRvdykgeyAvLyBhbmltYXRpb24gc3VwcG9ydGVkXHJcbiAgICAgICAgICAgICAgICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdhbmltYXRpb25lbmQnLCBjYi5iaW5kKHRoaXMpKVxyXG4gICAgICAgICAgICAgICAgICAgIGl0ZW0uY2xhc3NOYW1lICs9ICcgYW5pbWF0ZWQgYm91bmNlT3V0JzsgLy8gcmVxdWlyZXMgYW5pbWF0ZS5jc3NcclxuICAgICAgICAgICAgICAgIH0gZWxzZSBjYi5jYWxsKHRoaXMpIC8vIG5vIGFuaW1hdGlvbiwganVzdCByZW1vdmVcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB0aGlzLnJlbW92ZSA9IGZ1bmN0aW9uKGl0ZW0pIHtcclxuICAgICAgICAgICAgICAgIGl0ZW0ucGFyZW50Tm9kZS5yZW1vdmVDaGlsZChpdGVtKTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAvLyBhdHRhY2ggbGlzdGVuZXJcclxuICAgICAgICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMuY2xpY2tIYW5kbGVyLmJpbmQodGhpcyksIGZhbHNlKVxyXG4gICAgICAgIH1cclxuICAgIH1cclxuXHJcblxyXG4gICAgLyoqXHJcbiAgICAgKiBDb2xsYXBzZWQgY2FyZHNcclxuICAgICAqIFtkYXRhLXRvb2w9XCJjYXJkLWNvbGxhcHNlXCJdXHJcbiAgICAgKiBbZGF0YS1zdGFydC1jb2xsYXBzZWRdXHJcbiAgICAgKi9cclxuICAgIGZ1bmN0aW9uIGluaXRDYXJkQ29sbGFwc2UoKSB7XHJcbiAgICAgICAgdmFyIGNhcmR0b29sU2VsZWN0b3IgPSAnW2RhdGEtdG9vbD1cImNhcmQtY29sbGFwc2VcIl0nO1xyXG4gICAgICAgIHZhciBjYXJkTGlzdCA9IFtdLnNsaWNlLmNhbGwoZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChjYXJkdG9vbFNlbGVjdG9yKSlcclxuXHJcbiAgICAgICAgY2FyZExpc3QuZm9yRWFjaChmdW5jdGlvbihpdGVtKSB7XHJcbiAgICAgICAgICAgIHZhciBpbml0aWFsU3RhdGUgPSBpdGVtLmhhc0F0dHJpYnV0ZSgnZGF0YS1zdGFydC1jb2xsYXBzZWQnKVxyXG4gICAgICAgICAgICBuZXcgQ2FyZENvbGxhcHNlKGl0ZW0sIGluaXRpYWxTdGF0ZSk7XHJcbiAgICAgICAgfSlcclxuXHJcbiAgICAgICAgZnVuY3Rpb24gQ2FyZENvbGxhcHNlKGl0ZW0sIHN0YXJ0Q29sbGFwc2VkKSB7XHJcbiAgICAgICAgICAgIHZhciBFVkVOVF9TSE9XID0gJ2NhcmQuY29sbGFwc2Uuc2hvdyc7XHJcbiAgICAgICAgICAgIHZhciBFVkVOVF9ISURFID0gJ2NhcmQuY29sbGFwc2UuaGlkZSc7XHJcblxyXG4gICAgICAgICAgICB0aGlzLnN0YXRlID0gdHJ1ZTsgLy8gdHJ1ZSAtPiBzaG93IC8gZmFsc2UgLT4gaGlkZVxyXG4gICAgICAgICAgICB0aGlzLml0ZW0gPSBpdGVtO1xyXG4gICAgICAgICAgICB0aGlzLmNhcmRQYXJlbnQgPSBnZXRDYXJkUGFyZW50KHRoaXMuaXRlbSk7XHJcbiAgICAgICAgICAgIHRoaXMud3JhcHBlciA9IHRoaXMuY2FyZFBhcmVudC5xdWVyeVNlbGVjdG9yKCcuY2FyZC13cmFwcGVyJyk7XHJcblxyXG4gICAgICAgICAgICB0aGlzLnRvZ2dsZUNvbGxhcHNlID0gZnVuY3Rpb24oYWN0aW9uKSB7XHJcbiAgICAgICAgICAgICAgICB0cmlnZ2VyRXZlbnQoYWN0aW9uID8gRVZFTlRfU0hPVyA6IEVWRU5UX0hJREUsIHRoaXMuY2FyZFBhcmVudClcclxuICAgICAgICAgICAgICAgIHRoaXMud3JhcHBlci5zdHlsZS5tYXhIZWlnaHQgPSAoYWN0aW9uID8gdGhpcy53cmFwcGVyLnNjcm9sbEhlaWdodCA6IDApICsgJ3B4J1xyXG4gICAgICAgICAgICAgICAgdGhpcy5zdGF0ZSA9IGFjdGlvbjtcclxuICAgICAgICAgICAgICAgIHRoaXMudXBkYXRlSWNvbihhY3Rpb24pXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgdGhpcy51cGRhdGVJY29uID0gZnVuY3Rpb24oYWN0aW9uKSB7XHJcbiAgICAgICAgICAgICAgICB0aGlzLml0ZW0uZmlyc3RFbGVtZW50Q2hpbGQuY2xhc3NOYW1lID0gYWN0aW9uID8gJ2ZhIGZhLW1pbnVzJyA6ICdmYSBmYS1wbHVzJ1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIHRoaXMuY2xpY2tIYW5kbGVyID0gZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICB0aGlzLnRvZ2dsZUNvbGxhcHNlKCF0aGlzLnN0YXRlKTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB0aGlzLmluaXRTdHlsZXMgPSBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgICAgIHRoaXMud3JhcHBlci5zdHlsZS5tYXhIZWlnaHQgPSB0aGlzLndyYXBwZXIuc2Nyb2xsSGVpZ2h0ICsgJ3B4JztcclxuICAgICAgICAgICAgICAgIHRoaXMud3JhcHBlci5zdHlsZS50cmFuc2l0aW9uID0gJ21heC1oZWlnaHQgMC41cyc7XHJcbiAgICAgICAgICAgICAgICB0aGlzLndyYXBwZXIuc3R5bGUub3ZlcmZsb3cgPSAnaGlkZGVuJztcclxuICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgLy8gcHJlcGFyZSBzdHlsZXMgZm9yIGNvbGxhcHNlIGFuaW1hdGlvblxyXG4gICAgICAgICAgICB0aGlzLmluaXRTdHlsZXMoKVxyXG4gICAgICAgICAgICAvLyBzZXQgaW5pdGlhbCBzdGF0ZSBpZiBwcm92aWRlZFxyXG4gICAgICAgICAgICBpZiAoc3RhcnRDb2xsYXBzZWQpIHtcclxuICAgICAgICAgICAgICAgIHRoaXMudG9nZ2xlQ29sbGFwc2UoZmFsc2UpXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgLy8gYXR0YWNoIGxpc3RlbmVyXHJcbiAgICAgICAgICAgIHRoaXMuaXRlbS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHRoaXMuY2xpY2tIYW5kbGVyLmJpbmQodGhpcyksIGZhbHNlKVxyXG5cclxuICAgICAgICB9XHJcbiAgICB9XHJcblxyXG5cclxuICAgIC8qKlxyXG4gICAgICogUmVmcmVzaCBjYXJkc1xyXG4gICAgICogW2RhdGEtdG9vbD1cImNhcmQtcmVmcmVzaFwiXVxyXG4gICAgICogW2RhdGEtc3Bpbm5lcj1cInN0YW5kYXJkXCJdXHJcbiAgICAgKi9cclxuICAgIGZ1bmN0aW9uIGluaXRDYXJkUmVmcmVzaCgpIHtcclxuXHJcbiAgICAgICAgdmFyIGNhcmR0b29sU2VsZWN0b3IgPSAnW2RhdGEtdG9vbD1cImNhcmQtcmVmcmVzaFwiXSc7XHJcbiAgICAgICAgdmFyIGNhcmRMaXN0ID0gW10uc2xpY2UuY2FsbChkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKGNhcmR0b29sU2VsZWN0b3IpKVxyXG5cclxuICAgICAgICBjYXJkTGlzdC5mb3JFYWNoKGZ1bmN0aW9uKGl0ZW0pIHtcclxuICAgICAgICAgICAgbmV3IENhcmRSZWZyZXNoKGl0ZW0pO1xyXG4gICAgICAgIH0pXHJcblxyXG4gICAgICAgIGZ1bmN0aW9uIENhcmRSZWZyZXNoKGl0ZW0pIHtcclxuICAgICAgICAgICAgdmFyIEVWRU5UX1JFRlJFU0ggPSAnY2FyZC5yZWZyZXNoJztcclxuICAgICAgICAgICAgdmFyIFdISVJMX0NMQVNTID0gJ3doaXJsJztcclxuICAgICAgICAgICAgdmFyIERFRkFVTFRfU1BJTk5FUiA9ICdzdGFuZGFyZCdcclxuXHJcbiAgICAgICAgICAgIHRoaXMuaXRlbSA9IGl0ZW07XHJcbiAgICAgICAgICAgIHRoaXMuY2FyZFBhcmVudCA9IGdldENhcmRQYXJlbnQodGhpcy5pdGVtKVxyXG4gICAgICAgICAgICB0aGlzLnNwaW5uZXIgPSAoKHRoaXMuaXRlbS5kYXRhc2V0IHx8IHt9KS5zcGlubmVyIHx8IERFRkFVTFRfU1BJTk5FUikuc3BsaXQoJyAnKTsgLy8gc3VwcG9ydCBzcGFjZSBzZXBhcmF0ZWQgY2xhc3Nlc1xyXG5cclxuICAgICAgICAgICAgdGhpcy5yZWZyZXNoID0gZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICAgICAgdmFyIGNhcmQgPSB0aGlzLmNhcmRQYXJlbnQ7XHJcbiAgICAgICAgICAgICAgICAvLyBzdGFydCBzaG93aW5nIHRoZSBzcGlubmVyXHJcbiAgICAgICAgICAgICAgICB0aGlzLnNob3dTcGlubmVyKGNhcmQsIHRoaXMuc3Bpbm5lcilcclxuICAgICAgICAgICAgICAgIC8vIGF0dGFjaCBhcyBwdWJsaWMgbWV0aG9kXHJcbiAgICAgICAgICAgICAgICBjYXJkLnJlbW92ZVNwaW5uZXIgPSB0aGlzLnJlbW92ZVNwaW5uZXIuYmluZCh0aGlzKTtcclxuICAgICAgICAgICAgICAgIC8vIFRyaWdnZXIgdGhlIGV2ZW50IGFuZCBzZW5kIHRoZSBjYXJkXHJcbiAgICAgICAgICAgICAgICB0cmlnZ2VyRXZlbnQoRVZFTlRfUkVGUkVTSCwgY2FyZCwgeyBjYXJkOiBjYXJkIH0pO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIHRoaXMuc2hvd1NwaW5uZXIgPSBmdW5jdGlvbihjYXJkLCBzcGlubmVyKSB7XHJcbiAgICAgICAgICAgICAgICBjYXJkLmNsYXNzTGlzdC5hZGQoV0hJUkxfQ0xBU1MpO1xyXG4gICAgICAgICAgICAgICAgc3Bpbm5lci5mb3JFYWNoKGZ1bmN0aW9uKHMpIHsgY2FyZC5jbGFzc0xpc3QuYWRkKHMpIH0pXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgdGhpcy5yZW1vdmVTcGlubmVyID0gZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICB0aGlzLmNhcmRQYXJlbnQuY2xhc3NMaXN0LnJlbW92ZShXSElSTF9DTEFTUyk7XHJcbiAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgIC8vIGF0dGFjaCBsaXN0ZW5lclxyXG4gICAgICAgICAgICB0aGlzLml0ZW0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0aGlzLnJlZnJlc2guYmluZCh0aGlzKSwgZmFsc2UpXHJcblxyXG4gICAgICAgIH1cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gR0xPQkFMIENPTlNUQU5UU1xyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG5cclxuICAgIHdpbmRvdy5BUFBfQ09MT1JTID0ge1xyXG4gICAgICAgICdwcmltYXJ5JzogICAgICAgICAgICAgICAgJyM1ZDljZWMnLFxyXG4gICAgICAgICdzdWNjZXNzJzogICAgICAgICAgICAgICAgJyMyN2MyNGMnLFxyXG4gICAgICAgICdpbmZvJzogICAgICAgICAgICAgICAgICAgJyMyM2I3ZTUnLFxyXG4gICAgICAgICd3YXJuaW5nJzogICAgICAgICAgICAgICAgJyNmZjkwMmInLFxyXG4gICAgICAgICdkYW5nZXInOiAgICAgICAgICAgICAgICAgJyNmMDUwNTAnLFxyXG4gICAgICAgICdpbnZlcnNlJzogICAgICAgICAgICAgICAgJyMxMzFlMjYnLFxyXG4gICAgICAgICdncmVlbic6ICAgICAgICAgICAgICAgICAgJyMzN2JjOWInLFxyXG4gICAgICAgICdwaW5rJzogICAgICAgICAgICAgICAgICAgJyNmNTMyZTUnLFxyXG4gICAgICAgICdwdXJwbGUnOiAgICAgICAgICAgICAgICAgJyM3MjY2YmEnLFxyXG4gICAgICAgICdkYXJrJzogICAgICAgICAgICAgICAgICAgJyMzYTNmNTEnLFxyXG4gICAgICAgICd5ZWxsb3cnOiAgICAgICAgICAgICAgICAgJyNmYWQ3MzInLFxyXG4gICAgICAgICdncmF5LWRhcmtlcic6ICAgICAgICAgICAgJyMyMzI3MzUnLFxyXG4gICAgICAgICdncmF5LWRhcmsnOiAgICAgICAgICAgICAgJyMzYTNmNTEnLFxyXG4gICAgICAgICdncmF5JzogICAgICAgICAgICAgICAgICAgJyNkZGU2ZTknLFxyXG4gICAgICAgICdncmF5LWxpZ2h0JzogICAgICAgICAgICAgJyNlNGVhZWMnLFxyXG4gICAgICAgICdncmF5LWxpZ2h0ZXInOiAgICAgICAgICAgJyNlZGYxZjInXHJcbiAgICB9O1xyXG5cclxuICAgIHdpbmRvdy5BUFBfTUVESUFRVUVSWSA9IHtcclxuICAgICAgICAnZGVza3RvcExHJzogICAgICAgICAgICAgMTIwMCxcclxuICAgICAgICAnZGVza3RvcCc6ICAgICAgICAgICAgICAgIDk5MixcclxuICAgICAgICAndGFibGV0JzogICAgICAgICAgICAgICAgIDc2OCxcclxuICAgICAgICAnbW9iaWxlJzogICAgICAgICAgICAgICAgIDQ4MFxyXG4gICAgfTtcclxuXHJcbn0pKCk7IiwiLy8gRlVMTFNDUkVFTlxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFNjcmVlbkZ1bGwpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRTY3JlZW5GdWxsKCkge1xyXG4gICAgICAgIGlmICh0eXBlb2Ygc2NyZWVuZnVsbCA9PT0gJ3VuZGVmaW5lZCcpIHJldHVybjtcclxuXHJcbiAgICAgICAgdmFyICRkb2MgPSAkKGRvY3VtZW50KTtcclxuICAgICAgICB2YXIgJGZzVG9nZ2xlciA9ICQoJ1tkYXRhLXRvZ2dsZS1mdWxsc2NyZWVuXScpO1xyXG5cclxuICAgICAgICAvLyBOb3Qgc3VwcG9ydGVkIHVuZGVyIElFXHJcbiAgICAgICAgdmFyIHVhID0gd2luZG93Lm5hdmlnYXRvci51c2VyQWdlbnQ7XHJcbiAgICAgICAgaWYgKHVhLmluZGV4T2YoXCJNU0lFIFwiKSA+IDAgfHwgISF1YS5tYXRjaCgvVHJpZGVudC4qcnZcXDoxMVxcLi8pKSB7XHJcbiAgICAgICAgICAgICRmc1RvZ2dsZXIuYWRkQ2xhc3MoJ2Qtbm9uZScpOyAvLyBoaWRlIGVsZW1lbnRcclxuICAgICAgICAgICAgcmV0dXJuOyAvLyBhbmQgYWJvcnRcclxuICAgICAgICB9XHJcblxyXG4gICAgICAgICRmc1RvZ2dsZXIub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XHJcblxyXG4gICAgICAgICAgICBpZiAoc2NyZWVuZnVsbC5lbmFibGVkKSB7XHJcblxyXG4gICAgICAgICAgICAgICAgc2NyZWVuZnVsbC50b2dnbGUoKTtcclxuXHJcbiAgICAgICAgICAgICAgICAvLyBTd2l0Y2ggaWNvbiBpbmRpY2F0b3JcclxuICAgICAgICAgICAgICAgIHRvZ2dsZUZTSWNvbigkZnNUb2dnbGVyKTtcclxuXHJcbiAgICAgICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnRnVsbHNjcmVlbiBub3QgZW5hYmxlZCcpO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIGlmIChzY3JlZW5mdWxsLnJhdyAmJiBzY3JlZW5mdWxsLnJhdy5mdWxsc2NyZWVuY2hhbmdlKVxyXG4gICAgICAgICAgICAkZG9jLm9uKHNjcmVlbmZ1bGwucmF3LmZ1bGxzY3JlZW5jaGFuZ2UsIGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgdG9nZ2xlRlNJY29uKCRmc1RvZ2dsZXIpO1xyXG4gICAgICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgZnVuY3Rpb24gdG9nZ2xlRlNJY29uKCRlbGVtZW50KSB7XHJcbiAgICAgICAgICAgIGlmIChzY3JlZW5mdWxsLmlzRnVsbHNjcmVlbilcclxuICAgICAgICAgICAgICAgICRlbGVtZW50LmNoaWxkcmVuKCdlbScpLnJlbW92ZUNsYXNzKCdmYS1leHBhbmQnKS5hZGRDbGFzcygnZmEtY29tcHJlc3MnKTtcclxuICAgICAgICAgICAgZWxzZVxyXG4gICAgICAgICAgICAgICAgJGVsZW1lbnQuY2hpbGRyZW4oJ2VtJykucmVtb3ZlQ2xhc3MoJ2ZhLWNvbXByZXNzJykuYWRkQ2xhc3MoJ2ZhLWV4cGFuZCcpO1xyXG4gICAgICAgIH1cclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIExPQUQgQ1VTVE9NIENTU1xyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdExvYWRDU1MpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRMb2FkQ1NTKCkge1xyXG5cclxuICAgICAgICAkKCdbZGF0YS1sb2FkLWNzc10nKS5vbignY2xpY2snLCBmdW5jdGlvbihlKSB7XHJcblxyXG4gICAgICAgICAgICB2YXIgZWxlbWVudCA9ICQodGhpcyk7XHJcblxyXG4gICAgICAgICAgICBpZiAoZWxlbWVudC5pcygnYScpKVxyXG4gICAgICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG5cclxuICAgICAgICAgICAgdmFyIHVyaSA9IGVsZW1lbnQuZGF0YSgnbG9hZENzcycpLFxyXG4gICAgICAgICAgICAgICAgbGluaztcclxuXHJcbiAgICAgICAgICAgIGlmICh1cmkpIHtcclxuICAgICAgICAgICAgICAgIGxpbmsgPSBjcmVhdGVMaW5rKHVyaSk7XHJcbiAgICAgICAgICAgICAgICBpZiAoIWxpbmspIHtcclxuICAgICAgICAgICAgICAgICAgICAkLmVycm9yKCdFcnJvciBjcmVhdGluZyBzdHlsZXNoZWV0IGxpbmsgZWxlbWVudC4nKTtcclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgICAgICQuZXJyb3IoJ05vIHN0eWxlc2hlZXQgbG9jYXRpb24gZGVmaW5lZC4nKTtcclxuICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICB9KTtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBjcmVhdGVMaW5rKHVyaSkge1xyXG4gICAgICAgIHZhciBsaW5rSWQgPSAnYXV0b2xvYWRlZC1zdHlsZXNoZWV0JyxcclxuICAgICAgICAgICAgb2xkTGluayA9ICQoJyMnICsgbGlua0lkKS5hdHRyKCdpZCcsIGxpbmtJZCArICctb2xkJyk7XHJcblxyXG4gICAgICAgICQoJ2hlYWQnKS5hcHBlbmQoJCgnPGxpbmsvPicpLmF0dHIoe1xyXG4gICAgICAgICAgICAnaWQnOiBsaW5rSWQsXHJcbiAgICAgICAgICAgICdyZWwnOiAnc3R5bGVzaGVldCcsXHJcbiAgICAgICAgICAgICdocmVmJzogdXJpXHJcbiAgICAgICAgfSkpO1xyXG5cclxuICAgICAgICBpZiAob2xkTGluay5sZW5ndGgpIHtcclxuICAgICAgICAgICAgb2xkTGluay5yZW1vdmUoKTtcclxuICAgICAgICB9XHJcblxyXG4gICAgICAgIHJldHVybiAkKCcjJyArIGxpbmtJZCk7XHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFRSQU5TTEFUSU9OXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0VHJhbnNsYXRpb24pO1xyXG5cclxuXHJcbiAgICB2YXIgcGF0aFByZWZpeCA9ICcvQ29udGVudC9pMThuJzsgLy8gZm9sZGVyIG9mIGpzb24gZmlsZXNcclxuICAgIHZhciBTVE9SQUdFS0VZID0gJ2pxLWFwcExhbmcnO1xyXG4gICAgdmFyIHNhdmVkTGFuZ3VhZ2UgPSBTdG9yYWdlcy5sb2NhbFN0b3JhZ2UuZ2V0KFNUT1JBR0VLRVkpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRUcmFuc2xhdGlvbigpIHtcclxuICAgICAgICBpMThuZXh0XHJcbiAgICAgICAgICAgIC51c2UoaTE4bmV4dFhIUkJhY2tlbmQpXHJcbiAgICAgICAgICAgIC8vIC51c2UoTGFuZ3VhZ2VEZXRlY3RvcilcclxuICAgICAgICAgICAgLmluaXQoe1xyXG4gICAgICAgICAgICAgICAgZmFsbGJhY2tMbmc6IHNhdmVkTGFuZ3VhZ2UgfHwgJ2VuJyxcclxuICAgICAgICAgICAgICAgIGJhY2tlbmQ6IHtcclxuICAgICAgICAgICAgICAgICAgICBsb2FkUGF0aDogcGF0aFByZWZpeCArICcve3tuc319LXt7bG5nfX0uanNvbicsXHJcbiAgICAgICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAgICAgbnM6IFsnc2l0ZSddLFxyXG4gICAgICAgICAgICAgICAgZGVmYXVsdE5TOiAnc2l0ZScsXHJcbiAgICAgICAgICAgICAgICBkZWJ1ZzogZmFsc2VcclxuICAgICAgICAgICAgfSwgZnVuY3Rpb24oZXJyLCB0KSB7XHJcbiAgICAgICAgICAgICAgICAvLyBpbml0aWFsaXplIGVsZW1lbnRzXHJcbiAgICAgICAgICAgICAgICBhcHBseVRyYW5sYXRpb25zKCk7XHJcbiAgICAgICAgICAgICAgICAvLyBsaXN0ZW4gdG8gbGFuZ3VhZ2UgY2hhbmdlc1xyXG4gICAgICAgICAgICAgICAgYXR0YWNoQ2hhbmdlTGlzdGVuZXIoKTtcclxuICAgICAgICAgICAgfSlcclxuXHJcbiAgICAgICAgZnVuY3Rpb24gYXBwbHlUcmFubGF0aW9ucygpIHtcclxuICAgICAgICAgICAgdmFyIGxpc3QgPSBbXS5zbGljZS5jYWxsKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWxvY2FsaXplXScpKVxyXG4gICAgICAgICAgICBsaXN0LmZvckVhY2goZnVuY3Rpb24oaXRlbSkge1xyXG4gICAgICAgICAgICAgICAgdmFyIGtleSA9IGl0ZW0uZ2V0QXR0cmlidXRlKCdkYXRhLWxvY2FsaXplJylcclxuICAgICAgICAgICAgICAgIGlmIChpMThuZXh0LmV4aXN0cyhrZXkpKSBpdGVtLmlubmVySFRNTCA9IGkxOG5leHQudChrZXkpO1xyXG4gICAgICAgICAgICB9KVxyXG4gICAgICAgIH1cclxuXHJcbiAgICAgICAgZnVuY3Rpb24gYXR0YWNoQ2hhbmdlTGlzdGVuZXIoKSB7XHJcbiAgICAgICAgICAgIHZhciBsaXN0ID0gW10uc2xpY2UuY2FsbChkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1zZXQtbGFuZ10nKSlcclxuICAgICAgICAgICAgbGlzdC5mb3JFYWNoKGZ1bmN0aW9uKGl0ZW0pIHtcclxuXHJcbiAgICAgICAgICAgICAgICBpdGVtLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICAgICAgICAgIGlmIChlLnRhcmdldC50YWdOYW1lID09PSAnQScpIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgICAgICAgICB2YXIgbGFuZyA9IGl0ZW0uZ2V0QXR0cmlidXRlKCdkYXRhLXNldC1sYW5nJylcclxuICAgICAgICAgICAgICAgICAgICBpZiAobGFuZykge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBpMThuZXh0LmNoYW5nZUxhbmd1YWdlKGxhbmcsIGZ1bmN0aW9uKGVycikge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGVycikgY29uc29sZS5sb2coZXJyKVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZWxzZSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYXBwbHlUcmFubGF0aW9ucygpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIFN0b3JhZ2VzLmxvY2FsU3RvcmFnZS5zZXQoU1RPUkFHRUtFWSwgbGFuZyk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgICAgICBhY3RpdmF0ZURyb3Bkb3duKGl0ZW0pXHJcbiAgICAgICAgICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgfVxyXG5cclxuICAgICAgICBmdW5jdGlvbiBhY3RpdmF0ZURyb3Bkb3duKGl0ZW0pIHtcclxuICAgICAgICAgICAgaWYgKGl0ZW0uY2xhc3NMaXN0LmNvbnRhaW5zKCdkcm9wZG93bi1pdGVtJykpIHtcclxuICAgICAgICAgICAgICAgIGl0ZW0ucGFyZW50RWxlbWVudC5wcmV2aW91c0VsZW1lbnRTaWJsaW5nLmlubmVySFRNTCA9IGl0ZW0uaW5uZXJIVE1MO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfVxyXG5cclxuICAgIH1cclxuXHJcblxyXG59KSgpOyIsIi8vIE5BVkJBUiBTRUFSQ0hcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXROYXZiYXJTZWFyY2gpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXROYXZiYXJTZWFyY2goKSB7XHJcblxyXG4gICAgICAgIHZhciBuYXZTZWFyY2ggPSBuZXcgbmF2YmFyU2VhcmNoSW5wdXQoKTtcclxuXHJcbiAgICAgICAgLy8gT3BlbiBzZWFyY2ggaW5wdXRcclxuICAgICAgICB2YXIgJHNlYXJjaE9wZW4gPSAkKCdbZGF0YS1zZWFyY2gtb3Blbl0nKTtcclxuXHJcbiAgICAgICAgJHNlYXJjaE9wZW5cclxuICAgICAgICAgICAgLm9uKCdjbGljaycsIGZ1bmN0aW9uKGUpIHsgZS5zdG9wUHJvcGFnYXRpb24oKTsgfSlcclxuICAgICAgICAgICAgLm9uKCdjbGljaycsIG5hdlNlYXJjaC50b2dnbGUpO1xyXG5cclxuICAgICAgICAvLyBDbG9zZSBzZWFyY2ggaW5wdXRcclxuICAgICAgICB2YXIgJHNlYXJjaERpc21pc3MgPSAkKCdbZGF0YS1zZWFyY2gtZGlzbWlzc10nKTtcclxuICAgICAgICB2YXIgaW5wdXRTZWxlY3RvciA9ICcubmF2YmFyLWZvcm0gaW5wdXRbdHlwZT1cInRleHRcIl0nO1xyXG5cclxuICAgICAgICAkKGlucHV0U2VsZWN0b3IpXHJcbiAgICAgICAgICAgIC5vbignY2xpY2snLCBmdW5jdGlvbihlKSB7IGUuc3RvcFByb3BhZ2F0aW9uKCk7IH0pXHJcbiAgICAgICAgICAgIC5vbigna2V5dXAnLCBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgICAgICBpZiAoZS5rZXlDb2RlID09IDI3KSAvLyBFU0NcclxuICAgICAgICAgICAgICAgICAgICBuYXZTZWFyY2guZGlzbWlzcygpO1xyXG4gICAgICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgLy8gY2xpY2sgYW55d2hlcmUgY2xvc2VzIHRoZSBzZWFyY2hcclxuICAgICAgICAkKGRvY3VtZW50KS5vbignY2xpY2snLCBuYXZTZWFyY2guZGlzbWlzcyk7XHJcbiAgICAgICAgLy8gZGlzbWlzc2FibGUgb3B0aW9uc1xyXG4gICAgICAgICRzZWFyY2hEaXNtaXNzXHJcbiAgICAgICAgICAgIC5vbignY2xpY2snLCBmdW5jdGlvbihlKSB7IGUuc3RvcFByb3BhZ2F0aW9uKCk7IH0pXHJcbiAgICAgICAgICAgIC5vbignY2xpY2snLCBuYXZTZWFyY2guZGlzbWlzcyk7XHJcblxyXG4gICAgfVxyXG5cclxuICAgIHZhciBuYXZiYXJTZWFyY2hJbnB1dCA9IGZ1bmN0aW9uKCkge1xyXG4gICAgICAgIHZhciBuYXZiYXJGb3JtU2VsZWN0b3IgPSAnZm9ybS5uYXZiYXItZm9ybSc7XHJcbiAgICAgICAgcmV0dXJuIHtcclxuICAgICAgICAgICAgdG9nZ2xlOiBmdW5jdGlvbigpIHtcclxuXHJcbiAgICAgICAgICAgICAgICB2YXIgbmF2YmFyRm9ybSA9ICQobmF2YmFyRm9ybVNlbGVjdG9yKTtcclxuXHJcbiAgICAgICAgICAgICAgICBuYXZiYXJGb3JtLnRvZ2dsZUNsYXNzKCdvcGVuJyk7XHJcblxyXG4gICAgICAgICAgICAgICAgdmFyIGlzT3BlbiA9IG5hdmJhckZvcm0uaGFzQ2xhc3MoJ29wZW4nKTtcclxuXHJcbiAgICAgICAgICAgICAgICBuYXZiYXJGb3JtLmZpbmQoJ2lucHV0JylbaXNPcGVuID8gJ2ZvY3VzJyA6ICdibHVyJ10oKTtcclxuXHJcbiAgICAgICAgICAgIH0sXHJcblxyXG4gICAgICAgICAgICBkaXNtaXNzOiBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgICAgICQobmF2YmFyRm9ybVNlbGVjdG9yKVxyXG4gICAgICAgICAgICAgICAgICAgIC5yZW1vdmVDbGFzcygnb3BlbicpIC8vIENsb3NlIGNvbnRyb2xcclxuICAgICAgICAgICAgICAgICAgICAuZmluZCgnaW5wdXRbdHlwZT1cInRleHRcIl0nKS5ibHVyKCkgLy8gcmVtb3ZlIGZvY3VzXHJcbiAgICAgICAgICAgICAgICAvLyAudmFsKCcnKSAgICAgICAgICAgICAgICAgICAgLy8gRW1wdHkgaW5wdXRcclxuICAgICAgICAgICAgICAgIDtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH07XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBOT1cgVElNRVJcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXROb3dUaW1lcik7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdE5vd1RpbWVyKCkge1xyXG5cclxuICAgICAgICBpZiAodHlwZW9mIG1vbWVudCA9PT0gJ3VuZGVmaW5lZCcpIHJldHVybjtcclxuXHJcbiAgICAgICAgJCgnW2RhdGEtbm93XScpLmVhY2goZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHZhciBlbGVtZW50ID0gJCh0aGlzKSxcclxuICAgICAgICAgICAgICAgIGZvcm1hdCA9IGVsZW1lbnQuZGF0YSgnZm9ybWF0Jyk7XHJcblxyXG4gICAgICAgICAgICBmdW5jdGlvbiB1cGRhdGVUaW1lKCkge1xyXG4gICAgICAgICAgICAgICAgdmFyIGR0ID0gbW9tZW50KG5ldyBEYXRlKCkpLmZvcm1hdChmb3JtYXQpO1xyXG4gICAgICAgICAgICAgICAgZWxlbWVudC50ZXh0KGR0KTtcclxuICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgdXBkYXRlVGltZSgpO1xyXG4gICAgICAgICAgICBzZXRJbnRlcnZhbCh1cGRhdGVUaW1lLCAxMDAwKTtcclxuXHJcbiAgICAgICAgfSk7XHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFRvZ2dsZSBSVEwgbW9kZSBmb3IgZGVtb1xyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRSVEwpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRSVEwoKSB7XHJcbiAgICAgICAgdmFyIG1haW5jc3MgPSAkKCcjbWFpbmNzcycpO1xyXG4gICAgICAgIHZhciBic2NzcyA9ICQoJyNic2NzcycpO1xyXG4gICAgICAgICQoJyNjaGstcnRsJykub24oJ2NoYW5nZScsIGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAvLyBhcHAgcnRsIGNoZWNrXHJcbiAgICAgICAgICAgIG1haW5jc3MuYXR0cignaHJlZicsIHRoaXMuY2hlY2tlZCA/ICcvQ29udGVudC9jc3MvYXBwLXJ0bC5jc3MnIDogJy9Db250ZW50L2Nzcy9hcHAuY3NzJyk7XHJcbiAgICAgICAgICAgIC8vIGJvb3RzdHJhcCBydGwgY2hlY2tcclxuICAgICAgICAgICAgYnNjc3MuYXR0cignaHJlZicsIHRoaXMuY2hlY2tlZCA/ICcvQ29udGVudC9jc3MvYm9vdHN0cmFwLXJ0bC5jc3MnIDogJy9Db250ZW50L2Nzcy9ib290c3RyYXAuY3NzJyk7XHJcbiAgICAgICAgfSk7XHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFNJREVCQVJcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0U2lkZWJhcik7XHJcblxyXG4gICAgdmFyICRodG1sO1xyXG4gICAgdmFyICRib2R5O1xyXG4gICAgdmFyICRzaWRlYmFyO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRTaWRlYmFyKCkge1xyXG5cclxuICAgICAgICAkaHRtbCA9ICQoJ2h0bWwnKTtcclxuICAgICAgICAkYm9keSA9ICQoJ2JvZHknKTtcclxuICAgICAgICAkc2lkZWJhciA9ICQoJy5zaWRlYmFyJyk7XHJcblxyXG4gICAgICAgIC8vIEFVVE9DT0xMQVBTRSBJVEVNU1xyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgIHZhciBzaWRlYmFyQ29sbGFwc2UgPSAkc2lkZWJhci5maW5kKCcuY29sbGFwc2UnKTtcclxuICAgICAgICBzaWRlYmFyQ29sbGFwc2Uub24oJ3Nob3cuYnMuY29sbGFwc2UnLCBmdW5jdGlvbihldmVudCkge1xyXG5cclxuICAgICAgICAgICAgZXZlbnQuc3RvcFByb3BhZ2F0aW9uKCk7XHJcbiAgICAgICAgICAgIGlmICgkKHRoaXMpLnBhcmVudHMoJy5jb2xsYXBzZScpLmxlbmd0aCA9PT0gMClcclxuICAgICAgICAgICAgICAgIHNpZGViYXJDb2xsYXBzZS5maWx0ZXIoJy5zaG93JykuY29sbGFwc2UoJ2hpZGUnKTtcclxuXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIFNJREVCQVIgQUNUSVZFIFNUQVRFXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgLy8gRmluZCBjdXJyZW50IGFjdGl2ZSBpdGVtXHJcbiAgICAgICAgdmFyIGN1cnJlbnRJdGVtID0gJCgnLnNpZGViYXIgLmFjdGl2ZScpLnBhcmVudHMoJ2xpJyk7XHJcblxyXG4gICAgICAgIC8vIGhvdmVyIG1vZGUgZG9uJ3QgdHJ5IHRvIGV4cGFuZCBhY3RpdmUgY29sbGFwc2VcclxuICAgICAgICBpZiAoIXVzZUFzaWRlSG92ZXIoKSlcclxuICAgICAgICAgICAgY3VycmVudEl0ZW1cclxuICAgICAgICAgICAgLmFkZENsYXNzKCdhY3RpdmUnKSAvLyBhY3RpdmF0ZSB0aGUgcGFyZW50XHJcbiAgICAgICAgICAgIC5jaGlsZHJlbignLmNvbGxhcHNlJykgLy8gZmluZCB0aGUgY29sbGFwc2VcclxuICAgICAgICAgICAgLmNvbGxhcHNlKCdzaG93Jyk7IC8vIGFuZCBzaG93IGl0XHJcblxyXG4gICAgICAgIC8vIHJlbW92ZSB0aGlzIGlmIHlvdSB1c2Ugb25seSBjb2xsYXBzaWJsZSBzaWRlYmFyIGl0ZW1zXHJcbiAgICAgICAgJHNpZGViYXIuZmluZCgnbGkgPiBhICsgdWwnKS5vbignc2hvdy5icy5jb2xsYXBzZScsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgaWYgKHVzZUFzaWRlSG92ZXIoKSkgZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAvLyBTSURFQkFSIENPTExBUFNFRCBJVEVNIEhBTkRMRVJcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuXHJcbiAgICAgICAgdmFyIGV2ZW50TmFtZSA9IGlzVG91Y2goKSA/ICdjbGljaycgOiAnbW91c2VlbnRlcic7XHJcbiAgICAgICAgdmFyIHN1Yk5hdiA9ICQoKTtcclxuICAgICAgICAkc2lkZWJhci5maW5kKCcuc2lkZWJhci1uYXYgPiBsaScpLm9uKGV2ZW50TmFtZSwgZnVuY3Rpb24oZSkge1xyXG5cclxuICAgICAgICAgICAgaWYgKGlzU2lkZWJhckNvbGxhcHNlZCgpIHx8IHVzZUFzaWRlSG92ZXIoKSkge1xyXG5cclxuICAgICAgICAgICAgICAgIHN1Yk5hdi50cmlnZ2VyKCdtb3VzZWxlYXZlJyk7XHJcbiAgICAgICAgICAgICAgICBzdWJOYXYgPSB0b2dnbGVNZW51SXRlbSgkKHRoaXMpKTtcclxuXHJcbiAgICAgICAgICAgICAgICAvLyBVc2VkIHRvIGRldGVjdCBjbGljayBhbmQgdG91Y2ggZXZlbnRzIG91dHNpZGUgdGhlIHNpZGViYXJcclxuICAgICAgICAgICAgICAgIHNpZGViYXJBZGRCYWNrZHJvcCgpO1xyXG4gICAgICAgICAgICB9XHJcblxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICB2YXIgc2lkZWJhckFueWNsaWNrQ2xvc2UgPSAkc2lkZWJhci5kYXRhKCdzaWRlYmFyQW55Y2xpY2tDbG9zZScpO1xyXG5cclxuICAgICAgICAvLyBBbGxvd3MgdG8gY2xvc2VcclxuICAgICAgICBpZiAodHlwZW9mIHNpZGViYXJBbnljbGlja0Nsb3NlICE9PSAndW5kZWZpbmVkJykge1xyXG5cclxuICAgICAgICAgICAgJCgnLndyYXBwZXInKS5vbignY2xpY2suc2lkZWJhcicsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgICAgIC8vIGRvbid0IGNoZWNrIGlmIHNpZGViYXIgbm90IHZpc2libGVcclxuICAgICAgICAgICAgICAgIGlmICghJGJvZHkuaGFzQ2xhc3MoJ2FzaWRlLXRvZ2dsZWQnKSkgcmV0dXJuO1xyXG5cclxuICAgICAgICAgICAgICAgIHZhciAkdGFyZ2V0ID0gJChlLnRhcmdldCk7XHJcbiAgICAgICAgICAgICAgICBpZiAoISR0YXJnZXQucGFyZW50cygnLmFzaWRlLWNvbnRhaW5lcicpLmxlbmd0aCAmJiAvLyBpZiBub3QgY2hpbGQgb2Ygc2lkZWJhclxyXG4gICAgICAgICAgICAgICAgICAgICEkdGFyZ2V0LmlzKCcjdXNlci1ibG9jay10b2dnbGUnKSAmJiAvLyB1c2VyIGJsb2NrIHRvZ2dsZSBhbmNob3JcclxuICAgICAgICAgICAgICAgICAgICAhJHRhcmdldC5wYXJlbnQoKS5pcygnI3VzZXItYmxvY2stdG9nZ2xlJykgLy8gdXNlciBibG9jayB0b2dnbGUgaWNvblxyXG4gICAgICAgICAgICAgICAgKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgJGJvZHkucmVtb3ZlQ2xhc3MoJ2FzaWRlLXRvZ2dsZWQnKTtcclxuICAgICAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgIH0pO1xyXG4gICAgICAgIH1cclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBzaWRlYmFyQWRkQmFja2Ryb3AoKSB7XHJcbiAgICAgICAgdmFyICRiYWNrZHJvcCA9ICQoJzxkaXYvPicsIHsgJ2NsYXNzJzogJ3NpZGVhYnItYmFja2Ryb3AnIH0pO1xyXG4gICAgICAgICRiYWNrZHJvcC5pbnNlcnRBZnRlcignLmFzaWRlLWNvbnRhaW5lcicpLm9uKFwiY2xpY2sgbW91c2VlbnRlclwiLCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgcmVtb3ZlRmxvYXRpbmdOYXYoKTtcclxuICAgICAgICB9KTtcclxuICAgIH1cclxuXHJcbiAgICAvLyBPcGVuIHRoZSBjb2xsYXBzZSBzaWRlYmFyIHN1Ym1lbnUgaXRlbXMgd2hlbiBvbiB0b3VjaCBkZXZpY2VzXHJcbiAgICAvLyAtIGRlc2t0b3Agb25seSBvcGVucyBvbiBob3ZlclxyXG4gICAgZnVuY3Rpb24gdG9nZ2xlVG91Y2hJdGVtKCRlbGVtZW50KSB7XHJcbiAgICAgICAgJGVsZW1lbnRcclxuICAgICAgICAgICAgLnNpYmxpbmdzKCdsaScpXHJcbiAgICAgICAgICAgIC5yZW1vdmVDbGFzcygnb3BlbicpXHJcbiAgICAgICAgJGVsZW1lbnRcclxuICAgICAgICAgICAgLnRvZ2dsZUNsYXNzKCdvcGVuJyk7XHJcbiAgICB9XHJcblxyXG4gICAgLy8gSGFuZGxlcyBob3ZlciB0byBvcGVuIGl0ZW1zIHVuZGVyIGNvbGxhcHNlZCBtZW51XHJcbiAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG4gICAgZnVuY3Rpb24gdG9nZ2xlTWVudUl0ZW0oJGxpc3RJdGVtKSB7XHJcblxyXG4gICAgICAgIHJlbW92ZUZsb2F0aW5nTmF2KCk7XHJcblxyXG4gICAgICAgIHZhciB1bCA9ICRsaXN0SXRlbS5jaGlsZHJlbigndWwnKTtcclxuXHJcbiAgICAgICAgaWYgKCF1bC5sZW5ndGgpIHJldHVybiAkKCk7XHJcbiAgICAgICAgaWYgKCRsaXN0SXRlbS5oYXNDbGFzcygnb3BlbicpKSB7XHJcbiAgICAgICAgICAgIHRvZ2dsZVRvdWNoSXRlbSgkbGlzdEl0ZW0pO1xyXG4gICAgICAgICAgICByZXR1cm4gJCgpO1xyXG4gICAgICAgIH1cclxuXHJcbiAgICAgICAgdmFyICRhc2lkZSA9ICQoJy5hc2lkZS1jb250YWluZXInKTtcclxuICAgICAgICB2YXIgJGFzaWRlSW5uZXIgPSAkKCcuYXNpZGUtaW5uZXInKTsgLy8gZm9yIHRvcCBvZmZzZXQgY2FsY3VsYXRpb25cclxuICAgICAgICAvLyBmbG9hdCBhc2lkZSB1c2VzIGV4dHJhIHBhZGRpbmcgb24gYXNpZGVcclxuICAgICAgICB2YXIgbWFyID0gcGFyc2VJbnQoJGFzaWRlSW5uZXIuY3NzKCdwYWRkaW5nLXRvcCcpLCAwKSArIHBhcnNlSW50KCRhc2lkZS5jc3MoJ3BhZGRpbmctdG9wJyksIDApO1xyXG5cclxuICAgICAgICB2YXIgc3ViTmF2ID0gdWwuY2xvbmUoKS5hcHBlbmRUbygkYXNpZGUpO1xyXG5cclxuICAgICAgICB0b2dnbGVUb3VjaEl0ZW0oJGxpc3RJdGVtKTtcclxuXHJcbiAgICAgICAgdmFyIGl0ZW1Ub3AgPSAoJGxpc3RJdGVtLnBvc2l0aW9uKCkudG9wICsgbWFyKSAtICRzaWRlYmFyLnNjcm9sbFRvcCgpO1xyXG4gICAgICAgIHZhciB2d0hlaWdodCA9IGRvY3VtZW50LmJvZHkuY2xpZW50SGVpZ2h0O1xyXG5cclxuICAgICAgICBzdWJOYXZcclxuICAgICAgICAgICAgLmFkZENsYXNzKCduYXYtZmxvYXRpbmcnKVxyXG4gICAgICAgICAgICAuY3NzKHtcclxuICAgICAgICAgICAgICAgIHBvc2l0aW9uOiBpc0ZpeGVkKCkgPyAnZml4ZWQnIDogJ2Fic29sdXRlJyxcclxuICAgICAgICAgICAgICAgIHRvcDogaXRlbVRvcCxcclxuICAgICAgICAgICAgICAgIGJvdHRvbTogKHN1Yk5hdi5vdXRlckhlaWdodCh0cnVlKSArIGl0ZW1Ub3AgPiB2d0hlaWdodCkgPyAwIDogJ2F1dG8nXHJcbiAgICAgICAgICAgIH0pO1xyXG5cclxuICAgICAgICBzdWJOYXYub24oJ21vdXNlbGVhdmUnLCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgdG9nZ2xlVG91Y2hJdGVtKCRsaXN0SXRlbSk7XHJcbiAgICAgICAgICAgIHN1Yk5hdi5yZW1vdmUoKTtcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgcmV0dXJuIHN1Yk5hdjtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiByZW1vdmVGbG9hdGluZ05hdigpIHtcclxuICAgICAgICAkKCcuc2lkZWJhci1zdWJuYXYubmF2LWZsb2F0aW5nJykucmVtb3ZlKCk7XHJcbiAgICAgICAgJCgnLnNpZGVhYnItYmFja2Ryb3AnKS5yZW1vdmUoKTtcclxuICAgICAgICAkKCcuc2lkZWJhciBsaS5vcGVuJykucmVtb3ZlQ2xhc3MoJ29wZW4nKTtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBpc1RvdWNoKCkge1xyXG4gICAgICAgIHJldHVybiAkaHRtbC5oYXNDbGFzcygndG91Y2gnKTtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBpc1NpZGViYXJDb2xsYXBzZWQoKSB7XHJcbiAgICAgICAgcmV0dXJuICRib2R5Lmhhc0NsYXNzKCdhc2lkZS1jb2xsYXBzZWQnKSB8fCAkYm9keS5oYXNDbGFzcygnYXNpZGUtY29sbGFwc2VkLXRleHQnKTtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBpc1NpZGViYXJUb2dnbGVkKCkge1xyXG4gICAgICAgIHJldHVybiAkYm9keS5oYXNDbGFzcygnYXNpZGUtdG9nZ2xlZCcpO1xyXG4gICAgfVxyXG5cclxuICAgIGZ1bmN0aW9uIGlzTW9iaWxlKCkge1xyXG4gICAgICAgIHJldHVybiBkb2N1bWVudC5ib2R5LmNsaWVudFdpZHRoIDwgQVBQX01FRElBUVVFUlkudGFibGV0O1xyXG4gICAgfVxyXG5cclxuICAgIGZ1bmN0aW9uIGlzRml4ZWQoKSB7XHJcbiAgICAgICAgcmV0dXJuICRib2R5Lmhhc0NsYXNzKCdsYXlvdXQtZml4ZWQnKTtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiB1c2VBc2lkZUhvdmVyKCkge1xyXG4gICAgICAgIHJldHVybiAkYm9keS5oYXNDbGFzcygnYXNpZGUtaG92ZXInKTtcclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gU0xJTVNDUk9MTFxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFNsaW1zU3JvbGwpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRTbGltc1Nyb2xsKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4gfHwgISQuZm4uc2xpbVNjcm9sbCkgcmV0dXJuO1xyXG5cclxuICAgICAgICAkKCdbZGF0YS1zY3JvbGxhYmxlXScpLmVhY2goZnVuY3Rpb24oKSB7XHJcblxyXG4gICAgICAgICAgICB2YXIgZWxlbWVudCA9ICQodGhpcyksXHJcbiAgICAgICAgICAgICAgICBkZWZhdWx0SGVpZ2h0ID0gMjUwO1xyXG5cclxuICAgICAgICAgICAgZWxlbWVudC5zbGltU2Nyb2xsKHtcclxuICAgICAgICAgICAgICAgIGhlaWdodDogKGVsZW1lbnQuZGF0YSgnaGVpZ2h0JykgfHwgZGVmYXVsdEhlaWdodClcclxuICAgICAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIH0pO1xyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBUYWJsZSBDaGVjayBBbGxcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRUYWJsZUNoZWNrQWxsKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0VGFibGVDaGVja0FsbCgpIHtcclxuXHJcbiAgICAgICAgJCgnW2RhdGEtY2hlY2stYWxsXScpLm9uKCdjaGFuZ2UnLCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgdmFyICR0aGlzID0gJCh0aGlzKSxcclxuICAgICAgICAgICAgICAgIGluZGV4ID0gJHRoaXMuaW5kZXgoKSArIDEsXHJcbiAgICAgICAgICAgICAgICBjaGVja2JveCA9ICR0aGlzLmZpbmQoJ2lucHV0W3R5cGU9XCJjaGVja2JveFwiXScpLFxyXG4gICAgICAgICAgICAgICAgdGFibGUgPSAkdGhpcy5wYXJlbnRzKCd0YWJsZScpO1xyXG4gICAgICAgICAgICAvLyBNYWtlIHN1cmUgdG8gYWZmZWN0IG9ubHkgdGhlIGNvcnJlY3QgY2hlY2tib3ggY29sdW1uXHJcbiAgICAgICAgICAgIHRhYmxlLmZpbmQoJ3Rib2R5ID4gdHIgPiB0ZDpudGgtY2hpbGQoJyArIGluZGV4ICsgJykgaW5wdXRbdHlwZT1cImNoZWNrYm94XCJdJylcclxuICAgICAgICAgICAgICAgIC5wcm9wKCdjaGVja2VkJywgY2hlY2tib3hbMF0uY2hlY2tlZCk7XHJcblxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gVE9HR0xFIFNUQVRFXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0VG9nZ2xlU3RhdGUpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRUb2dnbGVTdGF0ZSgpIHtcclxuXHJcbiAgICAgICAgdmFyICRib2R5ID0gJCgnYm9keScpO1xyXG4gICAgICAgIHZhciB0b2dnbGUgPSBuZXcgU3RhdGVUb2dnbGVyKCk7XHJcblxyXG4gICAgICAgICQoJ1tkYXRhLXRvZ2dsZS1zdGF0ZV0nKVxyXG4gICAgICAgICAgICAub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICAgICAgLy8gZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICAgICAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcclxuICAgICAgICAgICAgICAgIHZhciBlbGVtZW50ID0gJCh0aGlzKSxcclxuICAgICAgICAgICAgICAgICAgICBjbGFzc25hbWUgPSBlbGVtZW50LmRhdGEoJ3RvZ2dsZVN0YXRlJyksXHJcbiAgICAgICAgICAgICAgICAgICAgdGFyZ2V0ID0gZWxlbWVudC5kYXRhKCd0YXJnZXQnKSxcclxuICAgICAgICAgICAgICAgICAgICBub1BlcnNpc3QgPSAoZWxlbWVudC5hdHRyKCdkYXRhLW5vLXBlcnNpc3QnKSAhPT0gdW5kZWZpbmVkKTtcclxuXHJcbiAgICAgICAgICAgICAgICAvLyBTcGVjaWZ5IGEgdGFyZ2V0IHNlbGVjdG9yIHRvIHRvZ2dsZSBjbGFzc25hbWVcclxuICAgICAgICAgICAgICAgIC8vIHVzZSBib2R5IGJ5IGRlZmF1bHRcclxuICAgICAgICAgICAgICAgIHZhciAkdGFyZ2V0ID0gdGFyZ2V0ID8gJCh0YXJnZXQpIDogJGJvZHk7XHJcblxyXG4gICAgICAgICAgICAgICAgaWYgKGNsYXNzbmFtZSkge1xyXG4gICAgICAgICAgICAgICAgICAgIGlmICgkdGFyZ2V0Lmhhc0NsYXNzKGNsYXNzbmFtZSkpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgJHRhcmdldC5yZW1vdmVDbGFzcyhjbGFzc25hbWUpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoIW5vUGVyc2lzdClcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHRvZ2dsZS5yZW1vdmVTdGF0ZShjbGFzc25hbWUpO1xyXG4gICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICR0YXJnZXQuYWRkQ2xhc3MoY2xhc3NuYW1lKTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKCFub1BlcnNpc3QpXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB0b2dnbGUuYWRkU3RhdGUoY2xhc3NuYW1lKTtcclxuICAgICAgICAgICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgICAgIC8vIHNvbWUgZWxlbWVudHMgbWF5IG5lZWQgdGhpcyB3aGVuIHRvZ2dsZWQgY2xhc3MgY2hhbmdlIHRoZSBjb250ZW50IHNpemVcclxuICAgICAgICAgICAgICAgIGlmICh0eXBlb2YoRXZlbnQpID09PSAnZnVuY3Rpb24nKSB7IC8vIG1vZGVybiBicm93c2Vyc1xyXG4gICAgICAgICAgICAgICAgICAgIHdpbmRvdy5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudCgncmVzaXplJykpO1xyXG4gICAgICAgICAgICAgICAgfSBlbHNlIHsgLy8gb2xkIGJyb3dzZXJzIGFuZCBJRVxyXG4gICAgICAgICAgICAgICAgICAgIHZhciByZXNpemVFdmVudCA9IHdpbmRvdy5kb2N1bWVudC5jcmVhdGVFdmVudCgnVUlFdmVudHMnKTtcclxuICAgICAgICAgICAgICAgICAgICByZXNpemVFdmVudC5pbml0VUlFdmVudCgncmVzaXplJywgdHJ1ZSwgZmFsc2UsIHdpbmRvdywgMCk7XHJcbiAgICAgICAgICAgICAgICAgICAgd2luZG93LmRpc3BhdGNoRXZlbnQocmVzaXplRXZlbnQpO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG4gICAgLy8gSGFuZGxlIHN0YXRlcyB0by9mcm9tIGxvY2Fsc3RvcmFnZVxyXG4gICAgdmFyIFN0YXRlVG9nZ2xlciA9IGZ1bmN0aW9uKCkge1xyXG5cclxuICAgICAgICB2YXIgU1RPUkFHRV9LRVlfTkFNRSA9ICdqcS10b2dnbGVTdGF0ZSc7XHJcblxyXG4gICAgICAgIC8qKiBBZGQgYSBzdGF0ZSB0byB0aGUgYnJvd3NlciBzdG9yYWdlIHRvIGJlIHJlc3RvcmVkIGxhdGVyICovXHJcbiAgICAgICAgdGhpcy5hZGRTdGF0ZSA9IGZ1bmN0aW9uKGNsYXNzbmFtZSkge1xyXG4gICAgICAgICAgICB2YXIgZGF0YSA9IFN0b3JhZ2VzLmxvY2FsU3RvcmFnZS5nZXQoU1RPUkFHRV9LRVlfTkFNRSk7XHJcbiAgICAgICAgICAgIGlmIChkYXRhIGluc3RhbmNlb2YgQXJyYXkpIGRhdGEucHVzaChjbGFzc25hbWUpO1xyXG4gICAgICAgICAgICBlbHNlIGRhdGEgPSBbY2xhc3NuYW1lXTtcclxuICAgICAgICAgICAgU3RvcmFnZXMubG9jYWxTdG9yYWdlLnNldChTVE9SQUdFX0tFWV9OQU1FLCBkYXRhKTtcclxuICAgICAgICB9O1xyXG4gICAgICAgIC8qKiBSZW1vdmUgYSBzdGF0ZSBmcm9tIHRoZSBicm93c2VyIHN0b3JhZ2UgKi9cclxuICAgICAgICB0aGlzLnJlbW92ZVN0YXRlID0gZnVuY3Rpb24oY2xhc3NuYW1lKSB7XHJcbiAgICAgICAgICAgIHZhciBkYXRhID0gU3RvcmFnZXMubG9jYWxTdG9yYWdlLmdldChTVE9SQUdFX0tFWV9OQU1FKTtcclxuICAgICAgICAgICAgaWYgKGRhdGEpIHtcclxuICAgICAgICAgICAgICAgIHZhciBpbmRleCA9IGRhdGEuaW5kZXhPZihjbGFzc25hbWUpO1xyXG4gICAgICAgICAgICAgICAgaWYgKGluZGV4ICE9PSAtMSkgZGF0YS5zcGxpY2UoaW5kZXgsIDEpO1xyXG4gICAgICAgICAgICAgICAgU3RvcmFnZXMubG9jYWxTdG9yYWdlLnNldChTVE9SQUdFX0tFWV9OQU1FLCBkYXRhKTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH07XHJcbiAgICAgICAgLyoqIExvYWQgdGhlIHN0YXRlIHN0cmluZyBhbmQgcmVzdG9yZSB0aGUgY2xhc3NsaXN0ICovXHJcbiAgICAgICAgdGhpcy5yZXN0b3JlU3RhdGUgPSBmdW5jdGlvbigkZWxlbSkge1xyXG4gICAgICAgICAgICB2YXIgZGF0YSA9IFN0b3JhZ2VzLmxvY2FsU3RvcmFnZS5nZXQoU1RPUkFHRV9LRVlfTkFNRSk7XHJcbiAgICAgICAgICAgIGlmIChkYXRhIGluc3RhbmNlb2YgQXJyYXkpXHJcbiAgICAgICAgICAgICAgICAkZWxlbS5hZGRDbGFzcyhkYXRhLmpvaW4oJyAnKSk7XHJcbiAgICAgICAgfTtcclxuICAgIH07XHJcblxyXG4gICAgd2luZG93LlN0YXRlVG9nZ2xlciA9IFN0YXRlVG9nZ2xlcjtcclxuXHJcbn0pKCk7IiwiLyoqPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XHJcbiAqIE1vZHVsZTogdHJpZ2dlci1yZXNpemUuanNcclxuICogVHJpZ2dlcnMgYSB3aW5kb3cgcmVzaXplIGV2ZW50IGZyb20gYW55IGVsZW1lbnRcclxuID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSovXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0VHJpZ2dlclJlc2l6ZSk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdFRyaWdnZXJSZXNpemUoKSB7XHJcbiAgICAgICAgdmFyIGVsZW1lbnQgPSAkKCdbZGF0YS10cmlnZ2VyLXJlc2l6ZV0nKTtcclxuICAgICAgICB2YXIgdmFsdWUgPSBlbGVtZW50LmRhdGEoJ3RyaWdnZXJSZXNpemUnKVxyXG4gICAgICAgIGVsZW1lbnQub24oJ2NsaWNrJywgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICAvLyBhbGwgSUUgZnJpZW5kbHkgZGlzcGF0Y2hFdmVudFxyXG4gICAgICAgICAgICAgICAgdmFyIGV2dCA9IGRvY3VtZW50LmNyZWF0ZUV2ZW50KCdVSUV2ZW50cycpO1xyXG4gICAgICAgICAgICAgICAgZXZ0LmluaXRVSUV2ZW50KCdyZXNpemUnLCB0cnVlLCBmYWxzZSwgd2luZG93LCAwKTtcclxuICAgICAgICAgICAgICAgIHdpbmRvdy5kaXNwYXRjaEV2ZW50KGV2dCk7XHJcbiAgICAgICAgICAgICAgICAvLyBtb2Rlcm4gZGlzcGF0Y2hFdmVudCB3YXlcclxuICAgICAgICAgICAgICAgIC8vIHdpbmRvdy5kaXNwYXRjaEV2ZW50KG5ldyBFdmVudCgncmVzaXplJykpO1xyXG4gICAgICAgICAgICB9LCB2YWx1ZSB8fCAzMDApO1xyXG4gICAgICAgIH0pO1xyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBEZW1vIENhcmRzXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0Q2FyZERlbW8pO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRDYXJkRGVtbygpIHtcclxuXHJcbiAgICAgICAgLyoqXHJcbiAgICAgICAgICogVGhpcyBmdW5jdGlvbnMgc2hvdyBhIGRlbW9uc3RyYXRpb24gb2YgaG93IHRvIHVzZVxyXG4gICAgICAgICAqIHRoZSBjYXJkIHRvb2xzIHN5c3RlbSB2aWEgY3VzdG9tIGV2ZW50LlxyXG4gICAgICAgICAqL1xyXG4gICAgICAgIHZhciBjYXJkTGlzdCA9IFtdLnNsaWNlLmNhbGwoZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLmNhcmQuY2FyZC1kZW1vJykpO1xyXG4gICAgICAgIGNhcmRMaXN0LmZvckVhY2goZnVuY3Rpb24oaXRlbSkge1xyXG5cclxuICAgICAgICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdjYXJkLnJlZnJlc2gnLCBmdW5jdGlvbihldmVudCkge1xyXG4gICAgICAgICAgICAgICAgLy8gZ2V0IHRoZSBjYXJkIGVsZW1lbnQgdGhhdCBpcyByZWZyZXNoaW5nXHJcbiAgICAgICAgICAgICAgICB2YXIgY2FyZCA9IGV2ZW50LmRldGFpbC5jYXJkO1xyXG4gICAgICAgICAgICAgICAgLy8gcGVyZm9ybSBhbnkgYWN0aW9uIGhlcmUsIHdoZW4gaXQgaXMgZG9uZSxcclxuICAgICAgICAgICAgICAgIC8vIHJlbW92ZSB0aGUgc3Bpbm5lciBjYWxsaW5nIFwicmVtb3ZlU3Bpbm5lclwiXHJcbiAgICAgICAgICAgICAgICAvLyBzZXRUaW1lb3V0IHVzZWQgdG8gc2ltdWxhdGUgYXN5bmMgb3BlcmF0aW9uXHJcbiAgICAgICAgICAgICAgICBzZXRUaW1lb3V0KGNhcmQucmVtb3ZlU3Bpbm5lciwgMzAwMCk7XHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcignY2FyZC5jb2xsYXBzZS5oaWRlJywgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnQ2FyZCBDb2xsYXBzZSBIaWRlJyk7XHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcignY2FyZC5jb2xsYXBzZS5zaG93JywgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnQ2FyZCBDb2xsYXBzZSBTaG93Jyk7XHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcignY2FyZC5yZW1vdmUnLCBmdW5jdGlvbihldmVudCkge1xyXG4gICAgICAgICAgICAgICAgdmFyIGNvbmZpcm0gPSBldmVudC5kZXRhaWwuY29uZmlybTtcclxuICAgICAgICAgICAgICAgIHZhciBjYW5jZWwgPSBldmVudC5kZXRhaWwuY2FuY2VsO1xyXG4gICAgICAgICAgICAgICAgLy8gcGVyZm9ybSBhbnkgYWN0aW9uICBoZXJlXHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnUmVtb3ZpbmcgQ2FyZCcpO1xyXG4gICAgICAgICAgICAgICAgLy8gQ2FsbCBjb25maXJtKCkgdG8gY29udGludWUgcmVtb3ZpbmcgY2FyZFxyXG4gICAgICAgICAgICAgICAgLy8gb3RoZXJ3aXNlIGNhbGwgY2FuY2VsKClcclxuICAgICAgICAgICAgICAgIGNvbmZpcm0oKTtcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdjYXJkLnJlbW92ZWQnLCBmdW5jdGlvbihldmVudCkge1xyXG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coJ1JlbW92ZWQgQ2FyZCcpO1xyXG4gICAgICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgfSlcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIE5lc3RhYmxlIGRlbW9cclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXROZXN0YWJsZSk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdE5lc3RhYmxlKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4ubmVzdGFibGUpIHJldHVybjtcclxuXHJcbiAgICAgICAgdmFyIHVwZGF0ZU91dHB1dCA9IGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgdmFyIGxpc3QgPSBlLmxlbmd0aCA/IGUgOiAkKGUudGFyZ2V0KSxcclxuICAgICAgICAgICAgICAgIG91dHB1dCA9IGxpc3QuZGF0YSgnb3V0cHV0Jyk7XHJcbiAgICAgICAgICAgIGlmICh3aW5kb3cuSlNPTikge1xyXG4gICAgICAgICAgICAgICAgb3V0cHV0LnZhbCh3aW5kb3cuSlNPTi5zdHJpbmdpZnkobGlzdC5uZXN0YWJsZSgnc2VyaWFsaXplJykpKTsgLy8sIG51bGwsIDIpKTtcclxuICAgICAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgICAgIG91dHB1dC52YWwoJ0pTT04gYnJvd3NlciBzdXBwb3J0IHJlcXVpcmVkIGZvciB0aGlzIGRlbW8uJyk7XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9O1xyXG5cclxuICAgICAgICAvLyBhY3RpdmF0ZSBOZXN0YWJsZSBmb3IgbGlzdCAxXHJcbiAgICAgICAgJCgnI25lc3RhYmxlJykubmVzdGFibGUoe1xyXG4gICAgICAgICAgICAgICAgZ3JvdXA6IDFcclxuICAgICAgICAgICAgfSlcclxuICAgICAgICAgICAgLm9uKCdjaGFuZ2UnLCB1cGRhdGVPdXRwdXQpO1xyXG5cclxuICAgICAgICAvLyBhY3RpdmF0ZSBOZXN0YWJsZSBmb3IgbGlzdCAyXHJcbiAgICAgICAgJCgnI25lc3RhYmxlMicpLm5lc3RhYmxlKHtcclxuICAgICAgICAgICAgICAgIGdyb3VwOiAxXHJcbiAgICAgICAgICAgIH0pXHJcbiAgICAgICAgICAgIC5vbignY2hhbmdlJywgdXBkYXRlT3V0cHV0KTtcclxuXHJcbiAgICAgICAgLy8gb3V0cHV0IGluaXRpYWwgc2VyaWFsaXNlZCBkYXRhXHJcbiAgICAgICAgdXBkYXRlT3V0cHV0KCQoJyNuZXN0YWJsZScpLmRhdGEoJ291dHB1dCcsICQoJyNuZXN0YWJsZS1vdXRwdXQnKSkpO1xyXG4gICAgICAgIHVwZGF0ZU91dHB1dCgkKCcjbmVzdGFibGUyJykuZGF0YSgnb3V0cHV0JywgJCgnI25lc3RhYmxlMi1vdXRwdXQnKSkpO1xyXG5cclxuICAgICAgICAkKCcuanMtbmVzdGFibGUtYWN0aW9uJykub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICB2YXIgdGFyZ2V0ID0gJChlLnRhcmdldCksXHJcbiAgICAgICAgICAgICAgICBhY3Rpb24gPSB0YXJnZXQuZGF0YSgnYWN0aW9uJyk7XHJcbiAgICAgICAgICAgIGlmIChhY3Rpb24gPT09ICdleHBhbmQtYWxsJykge1xyXG4gICAgICAgICAgICAgICAgJCgnLmRkJykubmVzdGFibGUoJ2V4cGFuZEFsbCcpO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIGlmIChhY3Rpb24gPT09ICdjb2xsYXBzZS1hbGwnKSB7XHJcbiAgICAgICAgICAgICAgICAkKCcuZGQnKS5uZXN0YWJsZSgnY29sbGFwc2VBbGwnKTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLyoqPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XHJcbiAqIE1vZHVsZTogbm90aWZ5LmpzXHJcbiAqIENyZWF0ZSB0b2dnbGVhYmxlIG5vdGlmaWNhdGlvbnMgdGhhdCBmYWRlIG91dCBhdXRvbWF0aWNhbGx5LlxyXG4gKiBCYXNlZCBvbiBOb3RpZnkgYWRkb24gZnJvbSBVSUtpdCAoaHR0cDovL2dldHVpa2l0LmNvbS9kb2NzL2FkZG9uc19ub3RpZnkuaHRtbClcclxuICogW2RhdGEtdG9nZ2xlPVwibm90aWZ5XCJdXHJcbiAqIFtkYXRhLW9wdGlvbnM9XCJvcHRpb25zIGluIGpzb24gZm9ybWF0XCIgXVxyXG4gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09Ki9cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXROb3RpZnkpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXROb3RpZnkoKSB7XHJcblxyXG4gICAgICAgIHZhciBTZWxlY3RvciA9ICdbZGF0YS1ub3RpZnldJyxcclxuICAgICAgICAgICAgYXV0b2xvYWRTZWxlY3RvciA9ICdbZGF0YS1vbmxvYWRdJyxcclxuICAgICAgICAgICAgZG9jID0gJChkb2N1bWVudCk7XHJcblxyXG4gICAgICAgICQoU2VsZWN0b3IpLmVhY2goZnVuY3Rpb24oKSB7XHJcblxyXG4gICAgICAgICAgICB2YXIgJHRoaXMgPSAkKHRoaXMpLFxyXG4gICAgICAgICAgICAgICAgb25sb2FkID0gJHRoaXMuZGF0YSgnb25sb2FkJyk7XHJcblxyXG4gICAgICAgICAgICBpZiAob25sb2FkICE9PSB1bmRlZmluZWQpIHtcclxuICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgbm90aWZ5Tm93KCR0aGlzKTtcclxuICAgICAgICAgICAgICAgIH0sIDgwMCk7XHJcbiAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgICR0aGlzLm9uKCdjbGljaycsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgICAgIG5vdGlmeU5vdygkdGhpcyk7XHJcbiAgICAgICAgICAgIH0pO1xyXG5cclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gbm90aWZ5Tm93KCRlbGVtZW50KSB7XHJcbiAgICAgICAgdmFyIG1lc3NhZ2UgPSAkZWxlbWVudC5kYXRhKCdtZXNzYWdlJyksXHJcbiAgICAgICAgICAgIG9wdGlvbnMgPSAkZWxlbWVudC5kYXRhKCdvcHRpb25zJyk7XHJcblxyXG4gICAgICAgIGlmICghbWVzc2FnZSlcclxuICAgICAgICAgICAgJC5lcnJvcignTm90aWZ5OiBObyBtZXNzYWdlIHNwZWNpZmllZCcpO1xyXG5cclxuICAgICAgICAkLm5vdGlmeShtZXNzYWdlLCBvcHRpb25zIHx8IHt9KTtcclxuICAgIH1cclxuXHJcblxyXG59KSgpO1xyXG5cclxuXHJcbi8qKlxyXG4gKiBOb3RpZnkgQWRkb24gZGVmaW5pdGlvbiBhcyBqUXVlcnkgcGx1Z2luXHJcbiAqIEFkYXB0ZWQgdmVyc2lvbiB0byB3b3JrIHdpdGggQm9vdHN0cmFwIGNsYXNzZXNcclxuICogTW9yZSBpbmZvcm1hdGlvbiBodHRwOi8vZ2V0dWlraXQuY29tL2RvY3MvYWRkb25zX25vdGlmeS5odG1sXHJcbiAqL1xyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG5cclxuICAgIHZhciBjb250YWluZXJzID0ge30sXHJcbiAgICAgICAgbWVzc2FnZXMgPSB7fSxcclxuXHJcbiAgICAgICAgbm90aWZ5ID0gZnVuY3Rpb24ob3B0aW9ucykge1xyXG5cclxuICAgICAgICAgICAgaWYgKCQudHlwZShvcHRpb25zKSA9PSAnc3RyaW5nJykge1xyXG4gICAgICAgICAgICAgICAgb3B0aW9ucyA9IHsgbWVzc2FnZTogb3B0aW9ucyB9O1xyXG4gICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICBpZiAoYXJndW1lbnRzWzFdKSB7XHJcbiAgICAgICAgICAgICAgICBvcHRpb25zID0gJC5leHRlbmQob3B0aW9ucywgJC50eXBlKGFyZ3VtZW50c1sxXSkgPT0gJ3N0cmluZycgPyB7IHN0YXR1czogYXJndW1lbnRzWzFdIH0gOiBhcmd1bWVudHNbMV0pO1xyXG4gICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICByZXR1cm4gKG5ldyBNZXNzYWdlKG9wdGlvbnMpKS5zaG93KCk7XHJcbiAgICAgICAgfSxcclxuICAgICAgICBjbG9zZUFsbCA9IGZ1bmN0aW9uKGdyb3VwLCBpbnN0YW50bHkpIHtcclxuICAgICAgICAgICAgaWYgKGdyb3VwKSB7XHJcbiAgICAgICAgICAgICAgICBmb3IgKHZhciBpZCBpbiBtZXNzYWdlcykgeyBpZiAoZ3JvdXAgPT09IG1lc3NhZ2VzW2lkXS5ncm91cCkgbWVzc2FnZXNbaWRdLmNsb3NlKGluc3RhbnRseSk7IH1cclxuICAgICAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgICAgIGZvciAodmFyIGlkIGluIG1lc3NhZ2VzKSB7IG1lc3NhZ2VzW2lkXS5jbG9zZShpbnN0YW50bHkpOyB9XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9O1xyXG5cclxuICAgIHZhciBNZXNzYWdlID0gZnVuY3Rpb24ob3B0aW9ucykge1xyXG5cclxuICAgICAgICB2YXIgJHRoaXMgPSB0aGlzO1xyXG5cclxuICAgICAgICB0aGlzLm9wdGlvbnMgPSAkLmV4dGVuZCh7fSwgTWVzc2FnZS5kZWZhdWx0cywgb3B0aW9ucyk7XHJcblxyXG4gICAgICAgIHRoaXMudXVpZCA9IFwiSURcIiArIChuZXcgRGF0ZSgpLmdldFRpbWUoKSkgKyBcIlJBTkRcIiArIChNYXRoLmNlaWwoTWF0aC5yYW5kb20oKSAqIDEwMDAwMCkpO1xyXG4gICAgICAgIHRoaXMuZWxlbWVudCA9ICQoW1xyXG4gICAgICAgICAgICAvLyBhbGVydC1kaXNtaXNzYWJsZSBlbmFibGVzIGJzIGNsb3NlIGljb25cclxuICAgICAgICAgICAgJzxkaXYgY2xhc3M9XCJ1ay1ub3RpZnktbWVzc2FnZSBhbGVydC1kaXNtaXNzYWJsZVwiPicsXHJcbiAgICAgICAgICAgICc8YSBjbGFzcz1cImNsb3NlXCI+JnRpbWVzOzwvYT4nLFxyXG4gICAgICAgICAgICAnPGRpdj4nICsgdGhpcy5vcHRpb25zLm1lc3NhZ2UgKyAnPC9kaXY+JyxcclxuICAgICAgICAgICAgJzwvZGl2PidcclxuXHJcbiAgICAgICAgXS5qb2luKCcnKSkuZGF0YShcIm5vdGlmeU1lc3NhZ2VcIiwgdGhpcyk7XHJcblxyXG4gICAgICAgIC8vIHN0YXR1c1xyXG4gICAgICAgIGlmICh0aGlzLm9wdGlvbnMuc3RhdHVzKSB7XHJcbiAgICAgICAgICAgIHRoaXMuZWxlbWVudC5hZGRDbGFzcygnYWxlcnQgYWxlcnQtJyArIHRoaXMub3B0aW9ucy5zdGF0dXMpO1xyXG4gICAgICAgICAgICB0aGlzLmN1cnJlbnRzdGF0dXMgPSB0aGlzLm9wdGlvbnMuc3RhdHVzO1xyXG4gICAgICAgIH1cclxuXHJcbiAgICAgICAgdGhpcy5ncm91cCA9IHRoaXMub3B0aW9ucy5ncm91cDtcclxuXHJcbiAgICAgICAgbWVzc2FnZXNbdGhpcy51dWlkXSA9IHRoaXM7XHJcblxyXG4gICAgICAgIGlmICghY29udGFpbmVyc1t0aGlzLm9wdGlvbnMucG9zXSkge1xyXG4gICAgICAgICAgICBjb250YWluZXJzW3RoaXMub3B0aW9ucy5wb3NdID0gJCgnPGRpdiBjbGFzcz1cInVrLW5vdGlmeSB1ay1ub3RpZnktJyArIHRoaXMub3B0aW9ucy5wb3MgKyAnXCI+PC9kaXY+JykuYXBwZW5kVG8oJ2JvZHknKS5vbihcImNsaWNrXCIsIFwiLnVrLW5vdGlmeS1tZXNzYWdlXCIsIGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgJCh0aGlzKS5kYXRhKFwibm90aWZ5TWVzc2FnZVwiKS5jbG9zZSgpO1xyXG4gICAgICAgICAgICB9KTtcclxuICAgICAgICB9XHJcbiAgICB9O1xyXG5cclxuXHJcbiAgICAkLmV4dGVuZChNZXNzYWdlLnByb3RvdHlwZSwge1xyXG5cclxuICAgICAgICB1dWlkOiBmYWxzZSxcclxuICAgICAgICBlbGVtZW50OiBmYWxzZSxcclxuICAgICAgICB0aW1vdXQ6IGZhbHNlLFxyXG4gICAgICAgIGN1cnJlbnRzdGF0dXM6IFwiXCIsXHJcbiAgICAgICAgZ3JvdXA6IGZhbHNlLFxyXG5cclxuICAgICAgICBzaG93OiBmdW5jdGlvbigpIHtcclxuXHJcbiAgICAgICAgICAgIGlmICh0aGlzLmVsZW1lbnQuaXMoXCI6dmlzaWJsZVwiKSkgcmV0dXJuO1xyXG5cclxuICAgICAgICAgICAgdmFyICR0aGlzID0gdGhpcztcclxuXHJcbiAgICAgICAgICAgIGNvbnRhaW5lcnNbdGhpcy5vcHRpb25zLnBvc10uc2hvdygpLnByZXBlbmQodGhpcy5lbGVtZW50KTtcclxuXHJcbiAgICAgICAgICAgIHZhciBtYXJnaW5ib3R0b20gPSBwYXJzZUludCh0aGlzLmVsZW1lbnQuY3NzKFwibWFyZ2luLWJvdHRvbVwiKSwgMTApO1xyXG5cclxuICAgICAgICAgICAgdGhpcy5lbGVtZW50LmNzcyh7IFwib3BhY2l0eVwiOiAwLCBcIm1hcmdpbi10b3BcIjogLTEgKiB0aGlzLmVsZW1lbnQub3V0ZXJIZWlnaHQoKSwgXCJtYXJnaW4tYm90dG9tXCI6IDAgfSkuYW5pbWF0ZSh7IFwib3BhY2l0eVwiOiAxLCBcIm1hcmdpbi10b3BcIjogMCwgXCJtYXJnaW4tYm90dG9tXCI6IG1hcmdpbmJvdHRvbSB9LCBmdW5jdGlvbigpIHtcclxuXHJcbiAgICAgICAgICAgICAgICBpZiAoJHRoaXMub3B0aW9ucy50aW1lb3V0KSB7XHJcblxyXG4gICAgICAgICAgICAgICAgICAgIHZhciBjbG9zZWZuID0gZnVuY3Rpb24oKSB7ICR0aGlzLmNsb3NlKCk7IH07XHJcblxyXG4gICAgICAgICAgICAgICAgICAgICR0aGlzLnRpbWVvdXQgPSBzZXRUaW1lb3V0KGNsb3NlZm4sICR0aGlzLm9wdGlvbnMudGltZW91dCk7XHJcblxyXG4gICAgICAgICAgICAgICAgICAgICR0aGlzLmVsZW1lbnQuaG92ZXIoXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGZ1bmN0aW9uKCkgeyBjbGVhclRpbWVvdXQoJHRoaXMudGltZW91dCk7IH0sXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGZ1bmN0aW9uKCkgeyAkdGhpcy50aW1lb3V0ID0gc2V0VGltZW91dChjbG9zZWZuLCAkdGhpcy5vcHRpb25zLnRpbWVvdXQpOyB9XHJcbiAgICAgICAgICAgICAgICAgICAgKTtcclxuICAgICAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgIH0pO1xyXG5cclxuICAgICAgICAgICAgcmV0dXJuIHRoaXM7XHJcbiAgICAgICAgfSxcclxuXHJcbiAgICAgICAgY2xvc2U6IGZ1bmN0aW9uKGluc3RhbnRseSkge1xyXG5cclxuICAgICAgICAgICAgdmFyICR0aGlzID0gdGhpcyxcclxuICAgICAgICAgICAgICAgIGZpbmFsaXplID0gZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgJHRoaXMuZWxlbWVudC5yZW1vdmUoKTtcclxuXHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFjb250YWluZXJzWyR0aGlzLm9wdGlvbnMucG9zXS5jaGlsZHJlbigpLmxlbmd0aCkge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBjb250YWluZXJzWyR0aGlzLm9wdGlvbnMucG9zXS5oaWRlKCk7XHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgICAgICAgICBkZWxldGUgbWVzc2FnZXNbJHRoaXMudXVpZF07XHJcbiAgICAgICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgaWYgKHRoaXMudGltZW91dCkgY2xlYXJUaW1lb3V0KHRoaXMudGltZW91dCk7XHJcblxyXG4gICAgICAgICAgICBpZiAoaW5zdGFudGx5KSB7XHJcbiAgICAgICAgICAgICAgICBmaW5hbGl6ZSgpO1xyXG4gICAgICAgICAgICB9IGVsc2Uge1xyXG4gICAgICAgICAgICAgICAgdGhpcy5lbGVtZW50LmFuaW1hdGUoeyBcIm9wYWNpdHlcIjogMCwgXCJtYXJnaW4tdG9wXCI6IC0xICogdGhpcy5lbGVtZW50Lm91dGVySGVpZ2h0KCksIFwibWFyZ2luLWJvdHRvbVwiOiAwIH0sIGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgICAgIGZpbmFsaXplKCk7XHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0sXHJcblxyXG4gICAgICAgIGNvbnRlbnQ6IGZ1bmN0aW9uKGh0bWwpIHtcclxuXHJcbiAgICAgICAgICAgIHZhciBjb250YWluZXIgPSB0aGlzLmVsZW1lbnQuZmluZChcIj5kaXZcIik7XHJcblxyXG4gICAgICAgICAgICBpZiAoIWh0bWwpIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiBjb250YWluZXIuaHRtbCgpO1xyXG4gICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICBjb250YWluZXIuaHRtbChodG1sKTtcclxuXHJcbiAgICAgICAgICAgIHJldHVybiB0aGlzO1xyXG4gICAgICAgIH0sXHJcblxyXG4gICAgICAgIHN0YXR1czogZnVuY3Rpb24oc3RhdHVzKSB7XHJcblxyXG4gICAgICAgICAgICBpZiAoIXN0YXR1cykge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHRoaXMuY3VycmVudHN0YXR1cztcclxuICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgdGhpcy5lbGVtZW50LnJlbW92ZUNsYXNzKCdhbGVydCBhbGVydC0nICsgdGhpcy5jdXJyZW50c3RhdHVzKS5hZGRDbGFzcygnYWxlcnQgYWxlcnQtJyArIHN0YXR1cyk7XHJcblxyXG4gICAgICAgICAgICB0aGlzLmN1cnJlbnRzdGF0dXMgPSBzdGF0dXM7XHJcblxyXG4gICAgICAgICAgICByZXR1cm4gdGhpcztcclxuICAgICAgICB9XHJcbiAgICB9KTtcclxuXHJcbiAgICBNZXNzYWdlLmRlZmF1bHRzID0ge1xyXG4gICAgICAgIG1lc3NhZ2U6IFwiXCIsXHJcbiAgICAgICAgc3RhdHVzOiBcIm5vcm1hbFwiLFxyXG4gICAgICAgIHRpbWVvdXQ6IDUwMDAsXHJcbiAgICAgICAgZ3JvdXA6IG51bGwsXHJcbiAgICAgICAgcG9zOiAndG9wLWNlbnRlcidcclxuICAgIH07XHJcblxyXG5cclxuICAgICRbXCJub3RpZnlcIl0gPSBub3RpZnk7XHJcbiAgICAkW1wibm90aWZ5XCJdLm1lc3NhZ2UgPSBNZXNzYWdlO1xyXG4gICAgJFtcIm5vdGlmeVwiXS5jbG9zZUFsbCA9IGNsb3NlQWxsO1xyXG5cclxuICAgIHJldHVybiBub3RpZnk7XHJcblxyXG59KCkpOyIsIi8qKj09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxyXG4gKiBNb2R1bGU6IHBvcnRsZXQuanNcclxuICogRHJhZyBhbmQgZHJvcCBhbnkgY2FyZCB0byBjaGFuZ2UgaXRzIHBvc2l0aW9uXHJcbiAqIFRoZSBTZWxlY3RvciBzaG91bGQgY291bGQgYmUgYXBwbGllZCB0byBhbnkgb2JqZWN0IHRoYXQgY29udGFpbnNcclxuICogY2FyZCwgc28gLmNvbC0qIGVsZW1lbnQgYXJlIGlkZWFsLlxyXG4gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09Ki9cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICB2YXIgU1RPUkFHRV9LRVlfTkFNRSA9ICdqcS1wb3J0bGV0U3RhdGUnO1xyXG5cclxuICAgICQoaW5pdFBvcnRsZXRzKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0UG9ydGxldHMoKSB7XHJcblxyXG4gICAgICAgIC8vIENvbXBvbmVudCBpcyBOT1Qgb3B0aW9uYWxcclxuICAgICAgICBpZiAoISQuZm4uc29ydGFibGUpIHJldHVybjtcclxuXHJcbiAgICAgICAgdmFyIFNlbGVjdG9yID0gJ1tkYXRhLXRvZ2dsZT1cInBvcnRsZXRcIl0nO1xyXG5cclxuICAgICAgICAkKFNlbGVjdG9yKS5zb3J0YWJsZSh7XHJcbiAgICAgICAgICAgIGNvbm5lY3RXaXRoOiAgICAgICAgICBTZWxlY3RvcixcclxuICAgICAgICAgICAgaXRlbXM6ICAgICAgICAgICAgICAgICdkaXYuY2FyZCcsXHJcbiAgICAgICAgICAgIGhhbmRsZTogICAgICAgICAgICAgICAnLnBvcnRsZXQtaGFuZGxlcicsXHJcbiAgICAgICAgICAgIG9wYWNpdHk6ICAgICAgICAgICAgICAwLjcsXHJcbiAgICAgICAgICAgIHBsYWNlaG9sZGVyOiAgICAgICAgICAncG9ydGxldCBib3gtcGxhY2Vob2xkZXInLFxyXG4gICAgICAgICAgICBjYW5jZWw6ICAgICAgICAgICAgICAgJy5wb3J0bGV0LWNhbmNlbCcsXHJcbiAgICAgICAgICAgIGZvcmNlUGxhY2Vob2xkZXJTaXplOiB0cnVlLFxyXG4gICAgICAgICAgICBpZnJhbWVGaXg6ICAgICAgICAgICAgZmFsc2UsXHJcbiAgICAgICAgICAgIHRvbGVyYW5jZTogICAgICAgICAgICAncG9pbnRlcicsXHJcbiAgICAgICAgICAgIGhlbHBlcjogICAgICAgICAgICAgICAnb3JpZ2luYWwnLFxyXG4gICAgICAgICAgICByZXZlcnQ6ICAgICAgICAgICAgICAgMjAwLFxyXG4gICAgICAgICAgICBmb3JjZUhlbHBlclNpemU6ICAgICAgdHJ1ZSxcclxuICAgICAgICAgICAgdXBkYXRlOiAgICAgICAgICAgICAgIHNhdmVQb3J0bGV0T3JkZXIsXHJcbiAgICAgICAgICAgIGNyZWF0ZTogICAgICAgICAgICAgICBsb2FkUG9ydGxldE9yZGVyXHJcbiAgICAgICAgfSlcclxuICAgICAgICAvLyBvcHRpb25hbGx5IGRpc2FibGVzIG1vdXNlIHNlbGVjdGlvblxyXG4gICAgICAgIC8vLmRpc2FibGVTZWxlY3Rpb24oKVxyXG4gICAgICAgIDtcclxuXHJcbiAgICB9XHJcblxyXG4gICAgZnVuY3Rpb24gc2F2ZVBvcnRsZXRPcmRlcihldmVudCwgdWkpIHtcclxuXHJcbiAgICAgICAgdmFyIGRhdGEgPSBTdG9yYWdlcy5sb2NhbFN0b3JhZ2UuZ2V0KFNUT1JBR0VfS0VZX05BTUUpO1xyXG5cclxuICAgICAgICBpZiAoIWRhdGEpIHsgZGF0YSA9IHt9OyB9XHJcblxyXG4gICAgICAgIGRhdGFbdGhpcy5pZF0gPSAkKHRoaXMpLnNvcnRhYmxlKCd0b0FycmF5Jyk7XHJcblxyXG4gICAgICAgIGlmIChkYXRhKSB7XHJcbiAgICAgICAgICAgIFN0b3JhZ2VzLmxvY2FsU3RvcmFnZS5zZXQoU1RPUkFHRV9LRVlfTkFNRSwgZGF0YSk7XHJcbiAgICAgICAgfVxyXG5cclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBsb2FkUG9ydGxldE9yZGVyKCkge1xyXG5cclxuICAgICAgICB2YXIgZGF0YSA9IFN0b3JhZ2VzLmxvY2FsU3RvcmFnZS5nZXQoU1RPUkFHRV9LRVlfTkFNRSk7XHJcblxyXG4gICAgICAgIGlmIChkYXRhKSB7XHJcblxyXG4gICAgICAgICAgICB2YXIgcG9ybGV0SWQgPSB0aGlzLmlkLFxyXG4gICAgICAgICAgICAgICAgY2FyZHMgPSBkYXRhW3BvcmxldElkXTtcclxuXHJcbiAgICAgICAgICAgIGlmIChjYXJkcykge1xyXG4gICAgICAgICAgICAgICAgdmFyIHBvcnRsZXQgPSAkKCcjJyArIHBvcmxldElkKTtcclxuXHJcbiAgICAgICAgICAgICAgICAkLmVhY2goY2FyZHMsIGZ1bmN0aW9uKGluZGV4LCB2YWx1ZSkge1xyXG4gICAgICAgICAgICAgICAgICAgICQoJyMnICsgdmFsdWUpLmFwcGVuZFRvKHBvcnRsZXQpO1xyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgfVxyXG5cclxuICAgIH1cclxuXHJcbiAgICAvLyBSZXNldCBwb3JsZXQgc2F2ZSBzdGF0ZVxyXG4gICAgd2luZG93LnJlc2V0UG9ybGV0cyA9IGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICBTdG9yYWdlcy5sb2NhbFN0b3JhZ2UucmVtb3ZlKFNUT1JBR0VfS0VZX05BTUUpO1xyXG4gICAgICAgIC8vIHJlbG9hZCB0aGUgcGFnZVxyXG4gICAgICAgIHdpbmRvdy5sb2NhdGlvbi5yZWxvYWQoKTtcclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gSFRNTDUgU29ydGFibGUgZGVtb1xyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFNvcnRhYmxlKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0U29ydGFibGUoKSB7XHJcblxyXG4gICAgICAgIGlmICh0eXBlb2Ygc29ydGFibGUgPT09ICd1bmRlZmluZWQnKSByZXR1cm47XHJcblxyXG4gICAgICAgIHNvcnRhYmxlKCcuc29ydGFibGUnLCB7XHJcbiAgICAgICAgICAgIGZvcmNlUGxhY2Vob2xkZXJTaXplOiB0cnVlLFxyXG4gICAgICAgICAgICBwbGFjZWhvbGRlcjogJzxkaXYgY2xhc3M9XCJib3gtcGxhY2Vob2xkZXIgcDAgbTBcIj48ZGl2PjwvZGl2PjwvZGl2PidcclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFN3ZWV0IEFsZXJ0XHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0U3dlZXRBbGVydCk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdFN3ZWV0QWxlcnQoKSB7XHJcblxyXG4gICAgICAgICQoJyNzd2FsLWRlbW8xJykub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgICAgICAgIHN3YWwoXCJIZXJlJ3MgYSBtZXNzYWdlIVwiKVxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAkKCcjc3dhbC1kZW1vMicpLm9uKCdjbGljaycsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICAgICAgICBzd2FsKFwiSGVyZSdzIGEgbWVzc2FnZSFcIiwgXCJJdCdzIHByZXR0eSwgaXNuJ3QgaXQ/XCIpXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgICQoJyNzd2FsLWRlbW8zJykub24oJ2NsaWNrJywgZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgICAgICAgIHN3YWwoXCJHb29kIGpvYiFcIiwgXCJZb3UgY2xpY2tlZCB0aGUgYnV0dG9uIVwiLCBcInN1Y2Nlc3NcIilcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgJCgnI3N3YWwtZGVtbzQnKS5vbignY2xpY2snLCBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgc3dhbCh7XHJcbiAgICAgICAgICAgICAgICB0aXRsZTogJ0FyZSB5b3Ugc3VyZT8nLFxyXG4gICAgICAgICAgICAgICAgdGV4dDogJ1lvdXIgd2lsbCBub3QgYmUgYWJsZSB0byByZWNvdmVyIHRoaXMgaW1hZ2luYXJ5IGZpbGUhJyxcclxuICAgICAgICAgICAgICAgIGljb246ICd3YXJuaW5nJyxcclxuICAgICAgICAgICAgICAgIGJ1dHRvbnM6IHtcclxuICAgICAgICAgICAgICAgICAgICBjYW5jZWw6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgY29uZmlybToge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB0ZXh0OiAnWWVzLCBkZWxldGUgaXQhJyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgdmFsdWU6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHZpc2libGU6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGNsYXNzTmFtZTogXCJiZy1kYW5nZXJcIixcclxuICAgICAgICAgICAgICAgICAgICAgICAgY2xvc2VNb2RhbDogdHJ1ZVxyXG4gICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfSkudGhlbihmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgICAgIHN3YWwoJ0Jvb3lhaCEnKTtcclxuICAgICAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAkKCcjc3dhbC1kZW1vNScpLm9uKCdjbGljaycsIGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICAgICAgICBzd2FsKHtcclxuICAgICAgICAgICAgICAgIHRpdGxlOiAnQXJlIHlvdSBzdXJlPycsXHJcbiAgICAgICAgICAgICAgICB0ZXh0OiAnWW91ciB3aWxsIG5vdCBiZSBhYmxlIHRvIHJlY292ZXIgdGhpcyBpbWFnaW5hcnkgZmlsZSEnLFxyXG4gICAgICAgICAgICAgICAgaWNvbjogJ3dhcm5pbmcnLFxyXG4gICAgICAgICAgICAgICAgYnV0dG9uczoge1xyXG4gICAgICAgICAgICAgICAgICAgIGNhbmNlbDoge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB0ZXh0OiAnTm8sIGNhbmNlbCBwbHghJyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgdmFsdWU6IG51bGwsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHZpc2libGU6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGNsYXNzTmFtZTogXCJcIixcclxuICAgICAgICAgICAgICAgICAgICAgICAgY2xvc2VNb2RhbDogZmFsc2VcclxuICAgICAgICAgICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAgICAgICAgIGNvbmZpcm06IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgdGV4dDogJ1llcywgZGVsZXRlIGl0IScsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHZhbHVlOiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICB2aXNpYmxlOiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBjbGFzc05hbWU6IFwiYmctZGFuZ2VyXCIsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGNsb3NlTW9kYWw6IGZhbHNlXHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9KS50aGVuKGZ1bmN0aW9uKGlzQ29uZmlybSkge1xyXG4gICAgICAgICAgICAgICAgaWYgKGlzQ29uZmlybSkge1xyXG4gICAgICAgICAgICAgICAgICAgIHN3YWwoJ0RlbGV0ZWQhJywgJ1lvdXIgaW1hZ2luYXJ5IGZpbGUgaGFzIGJlZW4gZGVsZXRlZC4nLCAnc3VjY2VzcycpO1xyXG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgICAgICAgICBzd2FsKCdDYW5jZWxsZWQnLCAnWW91ciBpbWFnaW5hcnkgZmlsZSBpcyBzYWZlIDopJywgJ2Vycm9yJyk7XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0pO1xyXG5cclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIEZ1bGwgQ2FsZW5kYXJcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICBpZiAodHlwZW9mIEZ1bGxDYWxlbmRhciA9PT0gJ3VuZGVmaW5lZCcpIHJldHVybjtcclxuXHJcbiAgICAvLyBXaGVuIGRvbSByZWFkeSwgaW5pdCBjYWxlbmRhciBhbmQgZXZlbnRzXHJcbiAgICAkKGluaXRFeHRlcm5hbEV2ZW50cyk7XHJcbiAgICAkKGluaXRGdWxsQ2FsZW5kYXIpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRGdWxsQ2FsZW5kYXIoKSB7XHJcblxyXG4gICAgICAgIHZhciBDYWxlbmRhciA9IEZ1bGxDYWxlbmRhci5DYWxlbmRhcjtcclxuICAgICAgICB2YXIgRHJhZ2dhYmxlID0gRnVsbENhbGVuZGFySW50ZXJhY3Rpb24uRHJhZ2dhYmxlO1xyXG5cclxuICAgICAgICAvKiBpbml0aWFsaXplIHRoZSBleHRlcm5hbCBldmVudHMgKi9cclxuICAgICAgICB2YXIgY29udGFpbmVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXh0ZXJuYWwtZXZlbnRzLWxpc3QnKTtcclxuICAgICAgICBuZXcgRHJhZ2dhYmxlKGNvbnRhaW5lckVsLCB7XHJcbiAgICAgICAgICAgIGl0ZW1TZWxlY3RvcjogJy5mY2UtZXZlbnQnLFxyXG4gICAgICAgICAgICBldmVudERhdGE6IGZ1bmN0aW9uKGV2ZW50RWwpIHtcclxuICAgICAgICAgICAgICAgIHJldHVybiB7XHJcbiAgICAgICAgICAgICAgICAgICAgdGl0bGU6IGV2ZW50RWwuaW5uZXJUZXh0LnRyaW0oKVxyXG4gICAgICAgICAgICAgICAgfTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAvKiBpbml0aWFsaXplIHRoZSBjYWxlbmRhciAqL1xyXG4gICAgICAgIHZhciBjYWxlbmRhckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbGVuZGFyJyk7XHJcbiAgICAgICAgdmFyIGNhbGVuZGFyID0gbmV3IENhbGVuZGFyKGNhbGVuZGFyRWwsIHtcclxuICAgICAgICAgICAgZXZlbnRzOiBjcmVhdGVEZW1vRXZlbnRzKCksXHJcbiAgICAgICAgICAgIHBsdWdpbnM6IFsnaW50ZXJhY3Rpb24nLCAnZGF5R3JpZCcsICd0aW1lR3JpZCcsICdsaXN0JywgJ2Jvb3RzdHJhcCddLFxyXG4gICAgICAgICAgICB0aGVtZVN5c3RlbTogJ2Jvb3RzdHJhcCcsXHJcbiAgICAgICAgICAgIGhlYWRlcjoge1xyXG4gICAgICAgICAgICAgICAgbGVmdDogJ3ByZXYsbmV4dCB0b2RheScsXHJcbiAgICAgICAgICAgICAgICBjZW50ZXI6ICd0aXRsZScsXHJcbiAgICAgICAgICAgICAgICByaWdodDogJ2RheUdyaWRNb250aCx0aW1lR3JpZFdlZWssdGltZUdyaWREYXksbGlzdFdlZWsnXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGVkaXRhYmxlOiB0cnVlLFxyXG4gICAgICAgICAgICBkcm9wcGFibGU6IHRydWUsIC8vIHRoaXMgYWxsb3dzIHRoaW5ncyB0byBiZSBkcm9wcGVkIG9udG8gdGhlIGNhbGVuZGFyXHJcbiAgICAgICAgICAgIGV2ZW50UmVjZWl2ZTogZnVuY3Rpb24oaW5mbykge1xyXG4gICAgICAgICAgICAgICAgdmFyIHN0eWxlcyA9IGdldENvbXB1dGVkU3R5bGUoaW5mby5kcmFnZ2VkRWwpO1xyXG4gICAgICAgICAgICAgICAgaW5mby5ldmVudC5zZXRQcm9wKCdiYWNrZ3JvdW5kQ29sb3InLCBzdHlsZXMuYmFja2dyb3VuZENvbG9yKTtcclxuICAgICAgICAgICAgICAgIGluZm8uZXZlbnQuc2V0UHJvcCgnYm9yZGVyQ29sb3InLCBzdHlsZXMuYm9yZGVyQ29sb3IpO1xyXG5cclxuICAgICAgICAgICAgICAgIC8vIGlzIHRoZSBcInJlbW92ZSBhZnRlciBkcm9wXCIgY2hlY2tib3ggY2hlY2tlZD9cclxuICAgICAgICAgICAgICAgIGlmIChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJvcC1yZW1vdmUnKS5jaGVja2VkKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgLy8gaWYgc28sIHJlbW92ZSB0aGUgZWxlbWVudCBmcm9tIHRoZSBcIkRyYWdnYWJsZSBFdmVudHNcIiBsaXN0XHJcbiAgICAgICAgICAgICAgICAgICAgaW5mby5kcmFnZ2VkRWwucGFyZW50Tm9kZS5yZW1vdmVDaGlsZChpbmZvLmRyYWdnZWRFbCk7XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9KTtcclxuICAgICAgICBjYWxlbmRhci5yZW5kZXIoKTtcclxuICAgIH1cclxuXHJcbiAgICBmdW5jdGlvbiBpbml0RXh0ZXJuYWxFdmVudHMoKSB7XHJcbiAgICAgICAgdmFyIGNvbG9yU2VsZWN0b3JDb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXh0ZXJuYWwtZXZlbnQtY29sb3Itc2VsZWN0b3InKTtcclxuICAgICAgICB2YXIgYWRkRXZlbnRCdXR0b24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXh0ZXJuYWwtZXZlbnQtYWRkLWJ0bicpO1xyXG4gICAgICAgIHZhciBldmVudE5hbWVJbnB1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHRlcm5hbC1ldmVudC1uYW1lJyk7XHJcbiAgICAgICAgdmFyIGNvbG9yU2VsZWN0b3JzID0gW10uc2xpY2UuY2FsbChjb2xvclNlbGVjdG9yQ29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJy5jaXJjbGUnKSk7XHJcbiAgICAgICAgdmFyIGN1cnJlbnRTZWxlY3RvciA9IGNvbG9yU2VsZWN0b3JDb250YWluZXIucXVlcnlTZWxlY3RvcignLmNpcmNsZScpOyAvLyBzZWxlY3QgZmlyc3QgYXMgZGVmYXVsdFxyXG4gICAgICAgIHZhciBjb250YWluZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHRlcm5hbC1ldmVudHMtbGlzdCcpO1xyXG5cclxuICAgICAgICAvLyBjb250cm9sIHRoZSBjb2xvciBzZWxlY3RvciBzZWxlY3RhYmxlIGJlaGF2aW9yXHJcbiAgICAgICAgY29sb3JTZWxlY3RvcnMuZm9yRWFjaChmdW5jdGlvbihzZWwpIHtcclxuICAgICAgICAgICAgc2VsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc2VsZWN0Q29sb3JTZWxlY3RvcihzZWwpKTtcclxuICAgICAgICB9KTtcclxuICAgICAgICAvLyBDcmVhdGUgYW5kIGFkZCBhIG5ldyBldmVudCB0byB0aGUgbGlzdFxyXG4gICAgICAgIGFkZEV2ZW50QnV0dG9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYWRkTmV3RXh0ZXJuYWxFdmVudCk7XHJcblxyXG4gICAgICAgIGZ1bmN0aW9uIHNlbGVjdENvbG9yU2VsZWN0b3Ioc2VsKSB7XHJcbiAgICAgICAgICAgIHJldHVybiBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgICAgICAvLyBkZXNlbGVjdCBhbGxcclxuICAgICAgICAgICAgICAgIGNvbG9yU2VsZWN0b3JzLmZvckVhY2godW5zZWxlY3RBbGxDb2xvclNlbGVjdG9yKTtcclxuICAgICAgICAgICAgICAgIC8vIHNlbGVjdCBjdXJyZW50XHJcbiAgICAgICAgICAgICAgICBzZWwuY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcclxuICAgICAgICAgICAgICAgIGN1cnJlbnRTZWxlY3RvciA9IHNlbDtcclxuICAgICAgICAgICAgfTtcclxuICAgICAgICB9XHJcblxyXG4gICAgICAgIGZ1bmN0aW9uIHVuc2VsZWN0QWxsQ29sb3JTZWxlY3RvcihlbCkge1xyXG4gICAgICAgICAgICBlbC5jbGFzc0xpc3QucmVtb3ZlKCdzZWxlY3RlZCcpO1xyXG4gICAgICAgIH1cclxuXHJcbiAgICAgICAgZnVuY3Rpb24gYWRkTmV3RXh0ZXJuYWxFdmVudCgpIHtcclxuICAgICAgICAgICAgdmFyIG5hbWUgPSBldmVudE5hbWVJbnB1dC52YWx1ZTtcclxuICAgICAgICAgICAgaWYgKG5hbWUpIHtcclxuICAgICAgICAgICAgICAgIHZhciBlbCA9IGNyZWF0ZUVsZW1lbnQoY3VycmVudFNlbGVjdG9yKTtcclxuICAgICAgICAgICAgICAgIGVsLmlubmVyVGV4dCA9IG5hbWU7XHJcbiAgICAgICAgICAgICAgICBjb250YWluZXJFbC5pbnNlcnRCZWZvcmUoZWwsIGNvbnRhaW5lckVsLmZpcnN0Q2hpbGQpOyAvLyBwcmVwcGVuZFxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfVxyXG5cclxuICAgICAgICBmdW5jdGlvbiBjcmVhdGVFbGVtZW50KGJhc2VFbGVtZW50KSB7XHJcbiAgICAgICAgICAgIHZhciBzdHlsZXMgPSBnZXRDb21wdXRlZFN0eWxlKGN1cnJlbnRTZWxlY3Rvcik7XHJcbiAgICAgICAgICAgIHZhciBlbGVtZW50ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XHJcbiAgICAgICAgICAgIGVsZW1lbnQuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gc3R5bGVzLmJhY2tncm91bmRDb2xvcjtcclxuICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5ib3JkZXJDb2xvciA9IHN0eWxlcy5ib3JkZXJDb2xvcjtcclxuICAgICAgICAgICAgZWxlbWVudC5zdHlsZS5jb2xvciA9ICcjZmZmJztcclxuICAgICAgICAgICAgZWxlbWVudC5jbGFzc05hbWUgPSAnZmNlLWV2ZW50JzsgLy8gbWFrZSBkcmFnZ2FibGVcclxuICAgICAgICAgICAgcmV0dXJuIGVsZW1lbnQ7XHJcbiAgICAgICAgfVxyXG4gICAgfVxyXG5cclxuICAgIC8qKlxyXG4gICAgICogQ3JlYXRlcyBhbiBhcnJheSBvZiBldmVudHMgdG8gZGlzcGxheSBpbiB0aGUgZmlyc3QgbG9hZCBvZiB0aGUgY2FsZW5kYXJcclxuICAgICAqIFdyYXAgaW50byB0aGlzIGZ1bmN0aW9uIGEgcmVxdWVzdCB0byBhIHNvdXJjZSB0byBnZXQgdmlhIGFqYXggdGhlIHN0b3JlZCBldmVudHNcclxuICAgICAqIEByZXR1cm4gQXJyYXkgVGhlIGFycmF5IHdpdGggdGhlIGV2ZW50c1xyXG4gICAgICovXHJcbiAgICBmdW5jdGlvbiBjcmVhdGVEZW1vRXZlbnRzKCkge1xyXG4gICAgICAgIC8vIERhdGUgZm9yIHRoZSBjYWxlbmRhciBldmVudHMgKGR1bW15IGRhdGEpXHJcbiAgICAgICAgdmFyIGRhdGUgPSBuZXcgRGF0ZSgpO1xyXG4gICAgICAgIHZhciBkID0gZGF0ZS5nZXREYXRlKCksXHJcbiAgICAgICAgICAgIG0gPSBkYXRlLmdldE1vbnRoKCksXHJcbiAgICAgICAgICAgIHkgPSBkYXRlLmdldEZ1bGxZZWFyKCk7XHJcblxyXG4gICAgICAgIHJldHVybiBbXHJcbiAgICAgICAgICAgIHtcclxuICAgICAgICAgICAgICAgIHRpdGxlOiAnQWxsIERheSBFdmVudCcsXHJcbiAgICAgICAgICAgICAgICBzdGFydDogbmV3IERhdGUoeSwgbSwgMSksXHJcbiAgICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZjU2OTU0JywgLy9yZWRcclxuICAgICAgICAgICAgICAgIGJvcmRlckNvbG9yOiAnI2Y1Njk1NCcgLy9yZWRcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAge1xyXG4gICAgICAgICAgICAgICAgdGl0bGU6ICdMb25nIEV2ZW50JyxcclxuICAgICAgICAgICAgICAgIHN0YXJ0OiBuZXcgRGF0ZSh5LCBtLCBkIC0gNSksXHJcbiAgICAgICAgICAgICAgICBlbmQ6IG5ldyBEYXRlKHksIG0sIGQgLSAyKSxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmMzljMTInLCAvL3llbGxvd1xyXG4gICAgICAgICAgICAgICAgYm9yZGVyQ29sb3I6ICcjZjM5YzEyJyAvL3llbGxvd1xyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICB7XHJcbiAgICAgICAgICAgICAgICB0aXRsZTogJ01lZXRpbmcnLFxyXG4gICAgICAgICAgICAgICAgc3RhcnQ6IG5ldyBEYXRlKHksIG0sIGQsIDEwLCAzMCksXHJcbiAgICAgICAgICAgICAgICBhbGxEYXk6IGZhbHNlLFxyXG4gICAgICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzAwNzNiNycsIC8vQmx1ZVxyXG4gICAgICAgICAgICAgICAgYm9yZGVyQ29sb3I6ICcjMDA3M2I3JyAvL0JsdWVcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAge1xyXG4gICAgICAgICAgICAgICAgdGl0bGU6ICdMdW5jaCcsXHJcbiAgICAgICAgICAgICAgICBzdGFydDogbmV3IERhdGUoeSwgbSwgZCwgMTIsIDApLFxyXG4gICAgICAgICAgICAgICAgZW5kOiBuZXcgRGF0ZSh5LCBtLCBkLCAxNCwgMCksXHJcbiAgICAgICAgICAgICAgICBhbGxEYXk6IGZhbHNlLFxyXG4gICAgICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzAwYzBlZicsIC8vSW5mbyAoYXF1YSlcclxuICAgICAgICAgICAgICAgIGJvcmRlckNvbG9yOiAnIzAwYzBlZicgLy9JbmZvIChhcXVhKVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICB7XHJcbiAgICAgICAgICAgICAgICB0aXRsZTogJ0JpcnRoZGF5IFBhcnR5JyxcclxuICAgICAgICAgICAgICAgIHN0YXJ0OiBuZXcgRGF0ZSh5LCBtLCBkICsgMSwgMTksIDApLFxyXG4gICAgICAgICAgICAgICAgZW5kOiBuZXcgRGF0ZSh5LCBtLCBkICsgMSwgMjIsIDMwKSxcclxuICAgICAgICAgICAgICAgIGFsbERheTogZmFsc2UsXHJcbiAgICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDBhNjVhJywgLy9TdWNjZXNzIChncmVlbilcclxuICAgICAgICAgICAgICAgIGJvcmRlckNvbG9yOiAnIzAwYTY1YScgLy9TdWNjZXNzIChncmVlbilcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAge1xyXG4gICAgICAgICAgICAgICAgdGl0bGU6ICdPcGVuIEdvb2dsZScsXHJcbiAgICAgICAgICAgICAgICBzdGFydDogbmV3IERhdGUoeSwgbSwgMjgpLFxyXG4gICAgICAgICAgICAgICAgZW5kOiBuZXcgRGF0ZSh5LCBtLCAyOSksXHJcbiAgICAgICAgICAgICAgICB1cmw6ICcvL2dvb2dsZS5jb20vJyxcclxuICAgICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMzYzhkYmMnLCAvL1ByaW1hcnkgKGxpZ2h0LWJsdWUpXHJcbiAgICAgICAgICAgICAgICBib3JkZXJDb2xvcjogJyMzYzhkYmMnIC8vUHJpbWFyeSAobGlnaHQtYmx1ZSlcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIF07XHJcbiAgICB9XHJcbn0pKCk7XHJcbiIsIi8vIEpRQ2xvdWRcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0V29yZENsb3VkKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0V29yZENsb3VkKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4ualFDbG91ZCkgcmV0dXJuO1xyXG5cclxuICAgICAgICAvL0NyZWF0ZSBhbiBhcnJheSBvZiB3b3JkIG9iamVjdHMsIGVhY2ggcmVwcmVzZW50aW5nIGEgd29yZCBpbiB0aGUgY2xvdWRcclxuICAgICAgICB2YXIgd29yZF9hcnJheSA9IFtcclxuICAgICAgICAgICAgeyB0ZXh0OiAnTG9yZW0nLCB3ZWlnaHQ6IDEzLCAvKmxpbms6ICdodHRwOi8vdGhlbWljb24uY28nKi8gfSxcclxuICAgICAgICAgICAgeyB0ZXh0OiAnSXBzdW0nLCB3ZWlnaHQ6IDEwLjUgfSxcclxuICAgICAgICAgICAgeyB0ZXh0OiAnRG9sb3InLCB3ZWlnaHQ6IDkuNCB9LFxyXG4gICAgICAgICAgICB7IHRleHQ6ICdTaXQnLCB3ZWlnaHQ6IDggfSxcclxuICAgICAgICAgICAgeyB0ZXh0OiAnQW1ldCcsIHdlaWdodDogNi4yIH0sXHJcbiAgICAgICAgICAgIHsgdGV4dDogJ0NvbnNlY3RldHVyJywgd2VpZ2h0OiA1IH0sXHJcbiAgICAgICAgICAgIHsgdGV4dDogJ0FkaXBpc2NpbmcnLCB3ZWlnaHQ6IDUgfSxcclxuICAgICAgICAgICAgeyB0ZXh0OiAnU2l0Jywgd2VpZ2h0OiA4IH0sXHJcbiAgICAgICAgICAgIHsgdGV4dDogJ0FtZXQnLCB3ZWlnaHQ6IDYuMiB9LFxyXG4gICAgICAgICAgICB7IHRleHQ6ICdDb25zZWN0ZXR1cicsIHdlaWdodDogNSB9LFxyXG4gICAgICAgICAgICB7IHRleHQ6ICdBZGlwaXNjaW5nJywgd2VpZ2h0OiA1IH1cclxuICAgICAgICBdO1xyXG5cclxuICAgICAgICAkKFwiI2pxY2xvdWRcIikualFDbG91ZCh3b3JkX2FycmF5LCB7XHJcbiAgICAgICAgICAgIHdpZHRoOiAyNDAsXHJcbiAgICAgICAgICAgIGhlaWdodDogMjAwLFxyXG4gICAgICAgICAgICBzdGVwczogN1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gU2VhcmNoIFJlc3VsdHNcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0U2VhcmNoKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0U2VhcmNoKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4uc2xpZGVyKSByZXR1cm47XHJcbiAgICAgICAgaWYgKCEkLmZuLmNob3NlbikgcmV0dXJuO1xyXG4gICAgICAgIGlmICghJC5mbi5kYXRlcGlja2VyKSByZXR1cm47XHJcblxyXG4gICAgICAgIC8vIEJPT1RTVFJBUCBTTElERVIgQ1RSTFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgICQoJ1tkYXRhLXVpLXNsaWRlcl0nKS5zbGlkZXIoKTtcclxuXHJcbiAgICAgICAgLy8gQ0hPU0VOXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgJCgnLmNob3Nlbi1zZWxlY3QnKS5jaG9zZW4oKTtcclxuXHJcbiAgICAgICAgLy8gREFURVRJTUVQSUNLRVJcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuICAgICAgICAkKCcjZGF0ZXRpbWVwaWNrZXInKS5kYXRlcGlja2VyKHtcclxuICAgICAgICAgICAgb3JpZW50YXRpb246ICdib3R0b20nLFxyXG4gICAgICAgICAgICBpY29uczoge1xyXG4gICAgICAgICAgICAgICAgdGltZTogJ2ZhIGZhLWNsb2NrLW8nLFxyXG4gICAgICAgICAgICAgICAgZGF0ZTogJ2ZhIGZhLWNhbGVuZGFyJyxcclxuICAgICAgICAgICAgICAgIHVwOiAnZmEgZmEtY2hldnJvbi11cCcsXHJcbiAgICAgICAgICAgICAgICBkb3duOiAnZmEgZmEtY2hldnJvbi1kb3duJyxcclxuICAgICAgICAgICAgICAgIHByZXZpb3VzOiAnZmEgZmEtY2hldnJvbi1sZWZ0JyxcclxuICAgICAgICAgICAgICAgIG5leHQ6ICdmYSBmYS1jaGV2cm9uLXJpZ2h0JyxcclxuICAgICAgICAgICAgICAgIHRvZGF5OiAnZmEgZmEtY3Jvc3NoYWlycycsXHJcbiAgICAgICAgICAgICAgICBjbGVhcjogJ2ZhIGZhLXRyYXNoJ1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBDb2xvciBwaWNrZXJcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRDb2xvclBpY2tlcik7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdENvbG9yUGlja2VyKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4uY29sb3JwaWNrZXIpIHJldHVybjtcclxuXHJcbiAgICAgICAgJCgnLmRlbW8tY29sb3JwaWNrZXInKS5jb2xvcnBpY2tlcigpO1xyXG5cclxuICAgICAgICAkKCcjZGVtb19zZWxlY3RvcnMnKS5jb2xvcnBpY2tlcih7XHJcbiAgICAgICAgICAgIGNvbG9yU2VsZWN0b3JzOiB7XHJcbiAgICAgICAgICAgICAgICAnZGVmYXVsdCc6ICcjNzc3Nzc3JyxcclxuICAgICAgICAgICAgICAgICdwcmltYXJ5JzogQVBQX0NPTE9SU1sncHJpbWFyeSddLFxyXG4gICAgICAgICAgICAgICAgJ3N1Y2Nlc3MnOiBBUFBfQ09MT1JTWydzdWNjZXNzJ10sXHJcbiAgICAgICAgICAgICAgICAnaW5mbyc6IEFQUF9DT0xPUlNbJ2luZm8nXSxcclxuICAgICAgICAgICAgICAgICd3YXJuaW5nJzogQVBQX0NPTE9SU1snd2FybmluZyddLFxyXG4gICAgICAgICAgICAgICAgJ2Rhbmdlcic6IEFQUF9DT0xPUlNbJ2RhbmdlciddXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIEZvcm1zIERlbW9cclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0Rm9ybXNEZW1vKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0Rm9ybXNEZW1vKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4uc2xpZGVyKSByZXR1cm47XHJcbiAgICAgICAgaWYgKCEkLmZuLmNob3NlbikgcmV0dXJuO1xyXG4gICAgICAgIGlmICghJC5mbi5pbnB1dG1hc2spIHJldHVybjtcclxuICAgICAgICBpZiAoISQuZm4uZmlsZXN0eWxlKSByZXR1cm47XHJcbiAgICAgICAgaWYgKCEkLmZuLnd5c2l3eWcpIHJldHVybjtcclxuICAgICAgICBpZiAoISQuZm4uZGF0ZXBpY2tlcikgcmV0dXJuO1xyXG5cclxuICAgICAgICAvLyBCT09UU1RSQVAgU0xJREVSIENUUkxcclxuICAgICAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuICAgICAgICAkKCdbZGF0YS11aS1zbGlkZXJdJykuc2xpZGVyKCk7XHJcblxyXG4gICAgICAgIC8vIENIT1NFTlxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgICQoJy5jaG9zZW4tc2VsZWN0JykuY2hvc2VuKCk7XHJcblxyXG4gICAgICAgIC8vIE1BU0tFRFxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgICQoJ1tkYXRhLW1hc2tlZF0nKS5pbnB1dG1hc2soKTtcclxuXHJcbiAgICAgICAgLy8gRklMRVNUWUxFXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgJCgnLmZpbGVzdHlsZScpLmZpbGVzdHlsZSgpO1xyXG5cclxuICAgICAgICAvLyBXWVNJV1lHXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgJCgnLnd5c2l3eWcnKS53eXNpd3lnKCk7XHJcblxyXG5cclxuICAgICAgICAvLyBEQVRFVElNRVBJQ0tFUlxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgICQoJyNkYXRldGltZXBpY2tlcjEnKS5kYXRlcGlja2VyKHtcclxuICAgICAgICAgICAgb3JpZW50YXRpb246ICdib3R0b20nLFxyXG4gICAgICAgICAgICBpY29uczoge1xyXG4gICAgICAgICAgICAgICAgdGltZTogJ2ZhIGZhLWNsb2NrLW8nLFxyXG4gICAgICAgICAgICAgICAgZGF0ZTogJ2ZhIGZhLWNhbGVuZGFyJyxcclxuICAgICAgICAgICAgICAgIHVwOiAnZmEgZmEtY2hldnJvbi11cCcsXHJcbiAgICAgICAgICAgICAgICBkb3duOiAnZmEgZmEtY2hldnJvbi1kb3duJyxcclxuICAgICAgICAgICAgICAgIHByZXZpb3VzOiAnZmEgZmEtY2hldnJvbi1sZWZ0JyxcclxuICAgICAgICAgICAgICAgIG5leHQ6ICdmYSBmYS1jaGV2cm9uLXJpZ2h0JyxcclxuICAgICAgICAgICAgICAgIHRvZGF5OiAnZmEgZmEtY3Jvc3NoYWlycycsXHJcbiAgICAgICAgICAgICAgICBjbGVhcjogJ2ZhIGZhLXRyYXNoJ1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcbiAgICAgICAgLy8gb25seSB0aW1lXHJcbiAgICAgICAgJCgnI2RhdGV0aW1lcGlja2VyMicpLmRhdGVwaWNrZXIoe1xyXG4gICAgICAgICAgICBmb3JtYXQ6ICdtbS1kZC15eXl5J1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLyoqPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XHJcbiAqIE1vZHVsZTogSW1hZ2UgQ3JvcHBlclxyXG4gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09Ki9cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRJbWFnZUNyb3BwZXIpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRJbWFnZUNyb3BwZXIoKSB7XHJcblxyXG4gICAgICAgIGlmICghJC5mbi5jcm9wcGVyKSByZXR1cm47XHJcblxyXG4gICAgICAgIHZhciAkaW1hZ2UgPSAkKCcuaW1nLWNvbnRhaW5lciA+IGltZycpLFxyXG4gICAgICAgICAgICAkZGF0YVggPSAkKCcjZGF0YVgnKSxcclxuICAgICAgICAgICAgJGRhdGFZID0gJCgnI2RhdGFZJyksXHJcbiAgICAgICAgICAgICRkYXRhSGVpZ2h0ID0gJCgnI2RhdGFIZWlnaHQnKSxcclxuICAgICAgICAgICAgJGRhdGFXaWR0aCA9ICQoJyNkYXRhV2lkdGgnKSxcclxuICAgICAgICAgICAgJGRhdGFSb3RhdGUgPSAkKCcjZGF0YVJvdGF0ZScpLFxyXG4gICAgICAgICAgICBvcHRpb25zID0ge1xyXG4gICAgICAgICAgICAgICAgLy8gZGF0YToge1xyXG4gICAgICAgICAgICAgICAgLy8gICB4OiA0MjAsXHJcbiAgICAgICAgICAgICAgICAvLyAgIHk6IDYwLFxyXG4gICAgICAgICAgICAgICAgLy8gICB3aWR0aDogNjQwLFxyXG4gICAgICAgICAgICAgICAgLy8gICBoZWlnaHQ6IDM2MFxyXG4gICAgICAgICAgICAgICAgLy8gfSxcclxuICAgICAgICAgICAgICAgIC8vIHN0cmljdDogZmFsc2UsXHJcbiAgICAgICAgICAgICAgICAvLyByZXNwb25zaXZlOiBmYWxzZSxcclxuICAgICAgICAgICAgICAgIC8vIGNoZWNrSW1hZ2VPcmlnaW46IGZhbHNlXHJcblxyXG4gICAgICAgICAgICAgICAgLy8gbW9kYWw6IGZhbHNlLFxyXG4gICAgICAgICAgICAgICAgLy8gZ3VpZGVzOiBmYWxzZSxcclxuICAgICAgICAgICAgICAgIC8vIGhpZ2hsaWdodDogZmFsc2UsXHJcbiAgICAgICAgICAgICAgICAvLyBiYWNrZ3JvdW5kOiBmYWxzZSxcclxuXHJcbiAgICAgICAgICAgICAgICAvLyBhdXRvQ3JvcDogZmFsc2UsXHJcbiAgICAgICAgICAgICAgICAvLyBhdXRvQ3JvcEFyZWE6IDAuNSxcclxuICAgICAgICAgICAgICAgIC8vIGRyYWdDcm9wOiBmYWxzZSxcclxuICAgICAgICAgICAgICAgIC8vIG1vdmFibGU6IGZhbHNlLFxyXG4gICAgICAgICAgICAgICAgLy8gcm90YXRhYmxlOiBmYWxzZSxcclxuICAgICAgICAgICAgICAgIC8vIHpvb21hYmxlOiBmYWxzZSxcclxuICAgICAgICAgICAgICAgIC8vIHRvdWNoRHJhZ1pvb206IGZhbHNlLFxyXG4gICAgICAgICAgICAgICAgLy8gbW91c2VXaGVlbFpvb206IGZhbHNlLFxyXG4gICAgICAgICAgICAgICAgLy8gY3JvcEJveE1vdmFibGU6IGZhbHNlLFxyXG4gICAgICAgICAgICAgICAgLy8gY3JvcEJveFJlc2l6YWJsZTogZmFsc2UsXHJcbiAgICAgICAgICAgICAgICAvLyBkb3VibGVDbGlja1RvZ2dsZTogZmFsc2UsXHJcblxyXG4gICAgICAgICAgICAgICAgLy8gbWluQ2FudmFzV2lkdGg6IDMyMCxcclxuICAgICAgICAgICAgICAgIC8vIG1pbkNhbnZhc0hlaWdodDogMTgwLFxyXG4gICAgICAgICAgICAgICAgLy8gbWluQ3JvcEJveFdpZHRoOiAxNjAsXHJcbiAgICAgICAgICAgICAgICAvLyBtaW5Dcm9wQm94SGVpZ2h0OiA5MCxcclxuICAgICAgICAgICAgICAgIC8vIG1pbkNvbnRhaW5lcldpZHRoOiAzMjAsXHJcbiAgICAgICAgICAgICAgICAvLyBtaW5Db250YWluZXJIZWlnaHQ6IDE4MCxcclxuXHJcbiAgICAgICAgICAgICAgICAvLyBidWlsZDogbnVsbCxcclxuICAgICAgICAgICAgICAgIC8vIGJ1aWx0OiBudWxsLFxyXG4gICAgICAgICAgICAgICAgLy8gZHJhZ3N0YXJ0OiBudWxsLFxyXG4gICAgICAgICAgICAgICAgLy8gZHJhZ21vdmU6IG51bGwsXHJcbiAgICAgICAgICAgICAgICAvLyBkcmFnZW5kOiBudWxsLFxyXG4gICAgICAgICAgICAgICAgLy8gem9vbWluOiBudWxsLFxyXG4gICAgICAgICAgICAgICAgLy8gem9vbW91dDogbnVsbCxcclxuXHJcbiAgICAgICAgICAgICAgICBhc3BlY3RSYXRpbzogMTYgLyA5LFxyXG4gICAgICAgICAgICAgICAgcHJldmlldzogJy5pbWctcHJldmlldycsXHJcbiAgICAgICAgICAgICAgICBjcm9wOiBmdW5jdGlvbihkYXRhKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgJGRhdGFYLnZhbChNYXRoLnJvdW5kKGRhdGEueCkpO1xyXG4gICAgICAgICAgICAgICAgICAgICRkYXRhWS52YWwoTWF0aC5yb3VuZChkYXRhLnkpKTtcclxuICAgICAgICAgICAgICAgICAgICAkZGF0YUhlaWdodC52YWwoTWF0aC5yb3VuZChkYXRhLmhlaWdodCkpO1xyXG4gICAgICAgICAgICAgICAgICAgICRkYXRhV2lkdGgudmFsKE1hdGgucm91bmQoZGF0YS53aWR0aCkpO1xyXG4gICAgICAgICAgICAgICAgICAgICRkYXRhUm90YXRlLnZhbChNYXRoLnJvdW5kKGRhdGEucm90YXRlKSk7XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH07XHJcblxyXG4gICAgICAgICRpbWFnZS5vbih7XHJcbiAgICAgICAgICAgICdidWlsZC5jcm9wcGVyJzogZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coZS50eXBlKTtcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgJ2J1aWx0LmNyb3BwZXInOiBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhlLnR5cGUpO1xyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAnZHJhZ3N0YXJ0LmNyb3BwZXInOiBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhlLnR5cGUsIGUuZHJhZ1R5cGUpO1xyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAnZHJhZ21vdmUuY3JvcHBlcic6IGZ1bmN0aW9uKGUpIHtcclxuICAgICAgICAgICAgICAgIGNvbnNvbGUubG9nKGUudHlwZSwgZS5kcmFnVHlwZSk7XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgICdkcmFnZW5kLmNyb3BwZXInOiBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhlLnR5cGUsIGUuZHJhZ1R5cGUpO1xyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAnem9vbWluLmNyb3BwZXInOiBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhlLnR5cGUpO1xyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAnem9vbW91dC5jcm9wcGVyJzogZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coZS50eXBlKTtcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgJ2NoYW5nZS5jcm9wcGVyJzogZnVuY3Rpb24oZSkge1xyXG4gICAgICAgICAgICAgICAgY29uc29sZS5sb2coZS50eXBlKTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0pLmNyb3BwZXIob3B0aW9ucyk7XHJcblxyXG5cclxuICAgICAgICAvLyBNZXRob2RzXHJcbiAgICAgICAgJChkb2N1bWVudC5ib2R5KS5vbignY2xpY2snLCAnW2RhdGEtbWV0aG9kXScsIGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICB2YXIgZGF0YSA9ICQodGhpcykuZGF0YSgpLFxyXG4gICAgICAgICAgICAgICAgJHRhcmdldCxcclxuICAgICAgICAgICAgICAgIHJlc3VsdDtcclxuXHJcbiAgICAgICAgICAgIGlmICghJGltYWdlLmRhdGEoJ2Nyb3BwZXInKSkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuO1xyXG4gICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICBpZiAoZGF0YS5tZXRob2QpIHtcclxuICAgICAgICAgICAgICAgIGRhdGEgPSAkLmV4dGVuZCh7fSwgZGF0YSk7IC8vIENsb25lIGEgbmV3IG9uZVxyXG5cclxuICAgICAgICAgICAgICAgIGlmICh0eXBlb2YgZGF0YS50YXJnZXQgIT09ICd1bmRlZmluZWQnKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgJHRhcmdldCA9ICQoZGF0YS50YXJnZXQpO1xyXG5cclxuICAgICAgICAgICAgICAgICAgICBpZiAodHlwZW9mIGRhdGEub3B0aW9uID09PSAndW5kZWZpbmVkJykge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB0cnkge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZGF0YS5vcHRpb24gPSBKU09OLnBhcnNlKCR0YXJnZXQudmFsKCkpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB9IGNhdGNoIChlKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhlLm1lc3NhZ2UpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgICAgIHJlc3VsdCA9ICRpbWFnZS5jcm9wcGVyKGRhdGEubWV0aG9kLCBkYXRhLm9wdGlvbik7XHJcblxyXG4gICAgICAgICAgICAgICAgaWYgKGRhdGEubWV0aG9kID09PSAnZ2V0Q3JvcHBlZENhbnZhcycpIHtcclxuICAgICAgICAgICAgICAgICAgICAkKCcjZ2V0Q3JvcHBlZENhbnZhc01vZGFsJykubW9kYWwoKS5maW5kKCcubW9kYWwtYm9keScpLmh0bWwocmVzdWx0KTtcclxuICAgICAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgICAgICBpZiAoJC5pc1BsYWluT2JqZWN0KHJlc3VsdCkgJiYgJHRhcmdldCkge1xyXG4gICAgICAgICAgICAgICAgICAgIHRyeSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICR0YXJnZXQudmFsKEpTT04uc3RyaW5naWZ5KHJlc3VsdCkpO1xyXG4gICAgICAgICAgICAgICAgICAgIH0gY2F0Y2ggKGUpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgY29uc29sZS5sb2coZS5tZXNzYWdlKTtcclxuICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSkub24oJ2tleWRvd24nLCBmdW5jdGlvbihlKSB7XHJcblxyXG4gICAgICAgICAgICBpZiAoISRpbWFnZS5kYXRhKCdjcm9wcGVyJykpIHtcclxuICAgICAgICAgICAgICAgIHJldHVybjtcclxuICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgc3dpdGNoIChlLndoaWNoKSB7XHJcbiAgICAgICAgICAgICAgICBjYXNlIDM3OlxyXG4gICAgICAgICAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgICAgICAgICAkaW1hZ2UuY3JvcHBlcignbW92ZScsIC0xLCAwKTtcclxuICAgICAgICAgICAgICAgICAgICBicmVhaztcclxuXHJcbiAgICAgICAgICAgICAgICBjYXNlIDM4OlxyXG4gICAgICAgICAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgICAgICAgICAkaW1hZ2UuY3JvcHBlcignbW92ZScsIDAsIC0xKTtcclxuICAgICAgICAgICAgICAgICAgICBicmVhaztcclxuXHJcbiAgICAgICAgICAgICAgICBjYXNlIDM5OlxyXG4gICAgICAgICAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgICAgICAgICAkaW1hZ2UuY3JvcHBlcignbW92ZScsIDEsIDApO1xyXG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xyXG5cclxuICAgICAgICAgICAgICAgIGNhc2UgNDA6XHJcbiAgICAgICAgICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICAgICAgICAgICAgICAgICRpbWFnZS5jcm9wcGVyKCdtb3ZlJywgMCwgMSk7XHJcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XHJcbiAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgfSk7XHJcblxyXG5cclxuICAgICAgICAvLyBJbXBvcnQgaW1hZ2VcclxuICAgICAgICB2YXIgJGlucHV0SW1hZ2UgPSAkKCcjaW5wdXRJbWFnZScpLFxyXG4gICAgICAgICAgICBVUkwgPSB3aW5kb3cuVVJMIHx8IHdpbmRvdy53ZWJraXRVUkwsXHJcbiAgICAgICAgICAgIGJsb2JVUkw7XHJcblxyXG4gICAgICAgIGlmIChVUkwpIHtcclxuICAgICAgICAgICAgJGlucHV0SW1hZ2UuY2hhbmdlKGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAgICAgdmFyIGZpbGVzID0gdGhpcy5maWxlcyxcclxuICAgICAgICAgICAgICAgICAgICBmaWxlO1xyXG5cclxuICAgICAgICAgICAgICAgIGlmICghJGltYWdlLmRhdGEoJ2Nyb3BwZXInKSkge1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybjtcclxuICAgICAgICAgICAgICAgIH1cclxuXHJcbiAgICAgICAgICAgICAgICBpZiAoZmlsZXMgJiYgZmlsZXMubGVuZ3RoKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgZmlsZSA9IGZpbGVzWzBdO1xyXG5cclxuICAgICAgICAgICAgICAgICAgICBpZiAoL15pbWFnZVxcL1xcdyskLy50ZXN0KGZpbGUudHlwZSkpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgYmxvYlVSTCA9IFVSTC5jcmVhdGVPYmplY3RVUkwoZmlsZSk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICRpbWFnZS5vbmUoJ2J1aWx0LmNyb3BwZXInLCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIFVSTC5yZXZva2VPYmplY3RVUkwoYmxvYlVSTCk7IC8vIFJldm9rZSB3aGVuIGxvYWQgY29tcGxldGVcclxuICAgICAgICAgICAgICAgICAgICAgICAgfSkuY3JvcHBlcigncmVzZXQnKS5jcm9wcGVyKCdyZXBsYWNlJywgYmxvYlVSTCk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICRpbnB1dEltYWdlLnZhbCgnJyk7XHJcbiAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgYWxlcnQoJ1BsZWFzZSBjaG9vc2UgYW4gaW1hZ2UgZmlsZS4nKTtcclxuICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0pO1xyXG4gICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICRpbnB1dEltYWdlLnBhcmVudCgpLnJlbW92ZSgpO1xyXG4gICAgICAgIH1cclxuXHJcblxyXG4gICAgICAgIC8vIE9wdGlvbnNcclxuICAgICAgICAkKCcuZG9jcy1vcHRpb25zIDpjaGVja2JveCcpLm9uKCdjaGFuZ2UnLCBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgdmFyICR0aGlzID0gJCh0aGlzKTtcclxuXHJcbiAgICAgICAgICAgIGlmICghJGltYWdlLmRhdGEoJ2Nyb3BwZXInKSkge1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuO1xyXG4gICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICBvcHRpb25zWyR0aGlzLnZhbCgpXSA9ICR0aGlzLnByb3AoJ2NoZWNrZWQnKTtcclxuICAgICAgICAgICAgJGltYWdlLmNyb3BwZXIoJ2Rlc3Ryb3knKS5jcm9wcGVyKG9wdGlvbnMpO1xyXG4gICAgICAgIH0pO1xyXG5cclxuXHJcbiAgICAgICAgLy8gVG9vbHRpcHNcclxuICAgICAgICAkKCdbZGF0YS10b2dnbGU9XCJ0b29sdGlwXCJdJykudG9vbHRpcCgpO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gU2VsZWN0MlxyXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFNlbGVjdDIpO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRTZWxlY3QyKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4uc2VsZWN0MikgcmV0dXJuO1xyXG5cclxuICAgICAgICAvLyBTZWxlY3QgMlxyXG5cclxuICAgICAgICAkKCcjc2VsZWN0Mi0xJykuc2VsZWN0Mih7XHJcbiAgICAgICAgICAgIHRoZW1lOiAnYm9vdHN0cmFwNCdcclxuICAgICAgICB9KTtcclxuICAgICAgICAkKCcjc2VsZWN0Mi0yJykuc2VsZWN0Mih7XHJcbiAgICAgICAgICAgIHRoZW1lOiAnYm9vdHN0cmFwNCdcclxuICAgICAgICB9KTtcclxuICAgICAgICAkKCcjc2VsZWN0Mi0zJykuc2VsZWN0Mih7XHJcbiAgICAgICAgICAgIHRoZW1lOiAnYm9vdHN0cmFwNCdcclxuICAgICAgICB9KTtcclxuICAgICAgICAkKCcjc2VsZWN0Mi00Jykuc2VsZWN0Mih7XHJcbiAgICAgICAgICAgIHBsYWNlaG9sZGVyOiAnU2VsZWN0IGEgc3RhdGUnLFxyXG4gICAgICAgICAgICBhbGxvd0NsZWFyOiB0cnVlLFxyXG4gICAgICAgICAgICB0aGVtZTogJ2Jvb3RzdHJhcDQnXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIoZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgaWYgKHR5cGVvZiBEcm9wem9uZSA9PT0gJ3VuZGVmaW5lZCcpIHJldHVybjtcclxuXHJcbiAgICAvLyBQcmV2ZW50IERyb3B6b25lIGZyb20gYXV0byBkaXNjb3ZlcmluZ1xyXG4gICAgLy8gVGhpcyBpcyB1c2VmdWwgd2hlbiB5b3Ugd2FudCB0byBjcmVhdGUgdGhlXHJcbiAgICAvLyBEcm9wem9uZSBwcm9ncmFtbWF0aWNhbGx5IGxhdGVyXHJcbiAgICBEcm9wem9uZS5hdXRvRGlzY292ZXIgPSBmYWxzZTtcclxuXHJcbiAgICAkKGluaXREcm9wem9uZSk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdERyb3B6b25lKCkge1xyXG5cclxuICAgICAgICAvLyBEcm9wem9uZSBzZXR0aW5nc1xyXG4gICAgICAgIHZhciBkcm9wem9uZU9wdGlvbnMgPSB7XHJcbiAgICAgICAgICAgIGF1dG9Qcm9jZXNzUXVldWU6IGZhbHNlLFxyXG4gICAgICAgICAgICB1cGxvYWRNdWx0aXBsZTogdHJ1ZSxcclxuICAgICAgICAgICAgcGFyYWxsZWxVcGxvYWRzOiAxMDAsXHJcbiAgICAgICAgICAgIG1heEZpbGVzOiAxMDAsXHJcbiAgICAgICAgICAgIGRpY3REZWZhdWx0TWVzc2FnZTogJzxlbSBjbGFzcz1cImZhIGZhLXVwbG9hZCB0ZXh0LW11dGVkXCI+PC9lbT48YnI+RHJvcCBmaWxlcyBoZXJlIHRvIHVwbG9hZCcsIC8vIGRlZmF1bHQgbWVzc2FnZXMgYmVmb3JlIGZpcnN0IGRyb3BcclxuICAgICAgICAgICAgcGFyYW1OYW1lOiAnZmlsZScsIC8vIFRoZSBuYW1lIHRoYXQgd2lsbCBiZSB1c2VkIHRvIHRyYW5zZmVyIHRoZSBmaWxlXHJcbiAgICAgICAgICAgIG1heEZpbGVzaXplOiAyLCAvLyBNQlxyXG4gICAgICAgICAgICBhZGRSZW1vdmVMaW5rczogdHJ1ZSxcclxuICAgICAgICAgICAgYWNjZXB0OiBmdW5jdGlvbihmaWxlLCBkb25lKSB7XHJcbiAgICAgICAgICAgICAgICBpZiAoZmlsZS5uYW1lID09PSAnanVzdGluYmllYmVyLmpwZycpIHtcclxuICAgICAgICAgICAgICAgICAgICBkb25lKCdOYWhhLCB5b3UgZG9udC4gOiknKTtcclxuICAgICAgICAgICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICAgICAgICAgZG9uZSgpO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICBpbml0OiBmdW5jdGlvbigpIHtcclxuICAgICAgICAgICAgICAgIHZhciBkekhhbmRsZXIgPSB0aGlzO1xyXG5cclxuICAgICAgICAgICAgICAgIHRoaXMuZWxlbWVudC5xdWVyeVNlbGVjdG9yKCdidXR0b25bdHlwZT1zdWJtaXRdJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xyXG4gICAgICAgICAgICAgICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XHJcbiAgICAgICAgICAgICAgICAgICAgZHpIYW5kbGVyLnByb2Nlc3NRdWV1ZSgpO1xyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgICAgICB0aGlzLm9uKCdhZGRlZGZpbGUnLCBmdW5jdGlvbihmaWxlKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgY29uc29sZS5sb2coJ0FkZGVkIGZpbGU6ICcgKyBmaWxlLm5hbWUpO1xyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgICAgICB0aGlzLm9uKCdyZW1vdmVkZmlsZScsIGZ1bmN0aW9uKGZpbGUpIHtcclxuICAgICAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnUmVtb3ZlZCBmaWxlOiAnICsgZmlsZS5uYW1lKTtcclxuICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICAgICAgdGhpcy5vbignc2VuZGluZ211bHRpcGxlJywgZnVuY3Rpb24oKSB7XHJcblxyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgICAgICB0aGlzLm9uKCdzdWNjZXNzbXVsdGlwbGUnLCBmdW5jdGlvbiggLypmaWxlcywgcmVzcG9uc2UqLyApIHtcclxuXHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgICAgIHRoaXMub24oJ2Vycm9ybXVsdGlwbGUnLCBmdW5jdGlvbiggLypmaWxlcywgcmVzcG9uc2UqLyApIHtcclxuXHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICB9O1xyXG5cclxuICAgICAgICB2YXIgZHJvcHpvbmVBcmVhID0gbmV3IERyb3B6b25lKCcjZHJvcHpvbmUtYXJlYScsIGRyb3B6b25lT3B0aW9ucyk7XHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiLCIvLyBGb3JtcyBEZW1vXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdFdpemFyZCk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdFdpemFyZCgpIHtcclxuXHJcbiAgICAgICAgaWYgKCEkLmZuLnZhbGlkYXRlKSByZXR1cm47XHJcblxyXG4gICAgICAgIC8vIEZPUk0gRVhBTVBMRVxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAgICAgICAgdmFyIGZvcm0gPSAkKFwiI2V4YW1wbGUtZm9ybVwiKTtcclxuICAgICAgICBmb3JtLnZhbGlkYXRlKHtcclxuICAgICAgICAgICAgZXJyb3JQbGFjZW1lbnQ6IGZ1bmN0aW9uIGVycm9yUGxhY2VtZW50KGVycm9yLCBlbGVtZW50KSB7IGVsZW1lbnQuYmVmb3JlKGVycm9yKTsgfSxcclxuICAgICAgICAgICAgcnVsZXM6IHtcclxuICAgICAgICAgICAgICAgIGNvbmZpcm06IHtcclxuICAgICAgICAgICAgICAgICAgICBlcXVhbFRvOiBcIiNwYXNzd29yZFwiXHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9KTtcclxuICAgICAgICBmb3JtLmNoaWxkcmVuKFwiZGl2XCIpLnN0ZXBzKHtcclxuICAgICAgICAgICAgaGVhZGVyVGFnOiBcImg0XCIsXHJcbiAgICAgICAgICAgIGJvZHlUYWc6IFwiZmllbGRzZXRcIixcclxuICAgICAgICAgICAgdHJhbnNpdGlvbkVmZmVjdDogXCJzbGlkZUxlZnRcIixcclxuICAgICAgICAgICAgb25TdGVwQ2hhbmdpbmc6IGZ1bmN0aW9uKGV2ZW50LCBjdXJyZW50SW5kZXgsIG5ld0luZGV4KSB7XHJcbiAgICAgICAgICAgICAgICBmb3JtLnZhbGlkYXRlKCkuc2V0dGluZ3MuaWdub3JlID0gXCI6ZGlzYWJsZWQsOmhpZGRlblwiO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGZvcm0udmFsaWQoKTtcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgb25GaW5pc2hpbmc6IGZ1bmN0aW9uKGV2ZW50LCBjdXJyZW50SW5kZXgpIHtcclxuICAgICAgICAgICAgICAgIGZvcm0udmFsaWRhdGUoKS5zZXR0aW5ncy5pZ25vcmUgPSBcIjpkaXNhYmxlZFwiO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGZvcm0udmFsaWQoKTtcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgb25GaW5pc2hlZDogZnVuY3Rpb24oZXZlbnQsIGN1cnJlbnRJbmRleCkge1xyXG4gICAgICAgICAgICAgICAgYWxlcnQoXCJTdWJtaXR0ZWQhXCIpO1xyXG5cclxuICAgICAgICAgICAgICAgIC8vIFN1Ym1pdCBmb3JtXHJcbiAgICAgICAgICAgICAgICAkKHRoaXMpLnN1Ym1pdCgpO1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIC8vIFZFUlRJQ0FMXHJcbiAgICAgICAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbiAgICAgICAgJChcIiNleGFtcGxlLXZlcnRpY2FsXCIpLnN0ZXBzKHtcclxuICAgICAgICAgICAgaGVhZGVyVGFnOiBcImg0XCIsXHJcbiAgICAgICAgICAgIGJvZHlUYWc6IFwic2VjdGlvblwiLFxyXG4gICAgICAgICAgICB0cmFuc2l0aW9uRWZmZWN0OiBcInNsaWRlTGVmdFwiLFxyXG4gICAgICAgICAgICBzdGVwc09yaWVudGF0aW9uOiBcInZlcnRpY2FsXCJcclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIFhlZGl0YWJsZSBEZW1vXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0WEVkaXRhYmxlKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0WEVkaXRhYmxlKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4uZWRpdGFibGUpIHJldHVyblxyXG5cclxuICAgICAgICAvLyBGb250IEF3ZXNvbWUgc3VwcG9ydFxyXG4gICAgICAgICQuZm4uZWRpdGFibGVmb3JtLmJ1dHRvbnMgPVxyXG4gICAgICAgICAgICAnPGJ1dHRvbiB0eXBlPVwic3VibWl0XCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnkgYnRuLXNtIGVkaXRhYmxlLXN1Ym1pdFwiPicgK1xyXG4gICAgICAgICAgICAnPGkgY2xhc3M9XCJmYSBmYS1mdyBmYS1jaGVja1wiPjwvaT4nICtcclxuICAgICAgICAgICAgJzwvYnV0dG9uPicgK1xyXG4gICAgICAgICAgICAnPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4gYnRuLWRlZmF1bHQgYnRuLXNtIGVkaXRhYmxlLWNhbmNlbFwiPicgK1xyXG4gICAgICAgICAgICAnPGkgY2xhc3M9XCJmYSBmYS1mdyBmYS10aW1lc1wiPjwvaT4nICtcclxuICAgICAgICAgICAgJzwvYnV0dG9uPic7XHJcblxyXG4gICAgICAgIC8vZGVmYXVsdHNcclxuICAgICAgICAvLyQuZm4uZWRpdGFibGUuZGVmYXVsdHMudXJsID0gJ3VybC90by9zZXJ2ZXInO1xyXG5cclxuICAgICAgICAvL2VuYWJsZSAvIGRpc2FibGVcclxuICAgICAgICAkKCcjZW5hYmxlJykuY2xpY2soZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICQoJyN1c2VyIC5lZGl0YWJsZScpLmVkaXRhYmxlKCd0b2dnbGVEaXNhYmxlZCcpO1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAvL2VkaXRhYmxlc1xyXG4gICAgICAgICQoJyN1c2VybmFtZScpLmVkaXRhYmxlKHtcclxuICAgICAgICAgICAgLy8gdXJsOiAndXJsL3RvL3NlcnZlcicsXHJcbiAgICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcclxuICAgICAgICAgICAgcGs6IDEsXHJcbiAgICAgICAgICAgIG5hbWU6ICd1c2VybmFtZScsXHJcbiAgICAgICAgICAgIHRpdGxlOiAnRW50ZXIgdXNlcm5hbWUnLFxyXG4gICAgICAgICAgICBtb2RlOiAnaW5saW5lJ1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAkKCcjZmlyc3RuYW1lJykuZWRpdGFibGUoe1xyXG4gICAgICAgICAgICB2YWxpZGF0ZTogZnVuY3Rpb24odmFsdWUpIHtcclxuICAgICAgICAgICAgICAgIGlmICgkLnRyaW0odmFsdWUpID09PSAnJykgcmV0dXJuICdUaGlzIGZpZWxkIGlzIHJlcXVpcmVkJztcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgbW9kZTogJ2lubGluZSdcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgJCgnI3NleCcpLmVkaXRhYmxlKHtcclxuICAgICAgICAgICAgcHJlcGVuZDogXCJub3Qgc2VsZWN0ZWRcIixcclxuICAgICAgICAgICAgc291cmNlOiBbXHJcbiAgICAgICAgICAgICAgICB7IHZhbHVlOiAxLCB0ZXh0OiAnTWFsZScgfSxcclxuICAgICAgICAgICAgICAgIHsgdmFsdWU6IDIsIHRleHQ6ICdGZW1hbGUnIH1cclxuICAgICAgICAgICAgXSxcclxuICAgICAgICAgICAgZGlzcGxheTogZnVuY3Rpb24odmFsdWUsIHNvdXJjZURhdGEpIHtcclxuICAgICAgICAgICAgICAgIHZhciBjb2xvcnMgPSB7IFwiXCI6IFwiZ3JheVwiLCAxOiBcImdyZWVuXCIsIDI6IFwiYmx1ZVwiIH0sXHJcbiAgICAgICAgICAgICAgICAgICAgZWxlbSA9ICQuZ3JlcChzb3VyY2VEYXRhLCBmdW5jdGlvbihvKSB7IHJldHVybiBvLnZhbHVlID09IHZhbHVlOyB9KTtcclxuXHJcbiAgICAgICAgICAgICAgICBpZiAoZWxlbS5sZW5ndGgpIHtcclxuICAgICAgICAgICAgICAgICAgICAkKHRoaXMpLnRleHQoZWxlbVswXS50ZXh0KS5jc3MoXCJjb2xvclwiLCBjb2xvcnNbdmFsdWVdKTtcclxuICAgICAgICAgICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICAgICAgICAgJCh0aGlzKS5lbXB0eSgpO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICBtb2RlOiAnaW5saW5lJ1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAkKCcjc3RhdHVzJykuZWRpdGFibGUoe1xyXG4gICAgICAgICAgICBtb2RlOiAnaW5saW5lJ1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAkKCcjZ3JvdXAnKS5lZGl0YWJsZSh7XHJcbiAgICAgICAgICAgIHNob3didXR0b25zOiBmYWxzZSxcclxuICAgICAgICAgICAgbW9kZTogJ2lubGluZSdcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgJCgnI2RvYicpLmVkaXRhYmxlKHtcclxuICAgICAgICAgICAgbW9kZTogJ2lubGluZSdcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgJCgnI2V2ZW50JykuZWRpdGFibGUoe1xyXG4gICAgICAgICAgICBwbGFjZW1lbnQ6ICdyaWdodCcsXHJcbiAgICAgICAgICAgIGNvbWJvZGF0ZToge1xyXG4gICAgICAgICAgICAgICAgZmlyc3RJdGVtOiAnbmFtZSdcclxuICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgbW9kZTogJ2lubGluZSdcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgJCgnI2NvbW1lbnRzJykuZWRpdGFibGUoe1xyXG4gICAgICAgICAgICBzaG93YnV0dG9uczogJ2JvdHRvbScsXHJcbiAgICAgICAgICAgIG1vZGU6ICdpbmxpbmUnXHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgICQoJyNub3RlJykuZWRpdGFibGUoe1xyXG4gICAgICAgICAgICBtb2RlOiAnaW5saW5lJ1xyXG4gICAgICAgIH0pO1xyXG4gICAgICAgICQoJyNwZW5jaWwnKS5jbGljayhmdW5jdGlvbihlKSB7XHJcbiAgICAgICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XHJcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgJCgnI25vdGUnKS5lZGl0YWJsZSgndG9nZ2xlJyk7XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgICQoJyN1c2VyIC5lZGl0YWJsZScpLm9uKCdoaWRkZW4nLCBmdW5jdGlvbihlLCByZWFzb24pIHtcclxuICAgICAgICAgICAgaWYgKHJlYXNvbiA9PT0gJ3NhdmUnIHx8IHJlYXNvbiA9PT0gJ25vY2hhbmdlJykge1xyXG4gICAgICAgICAgICAgICAgdmFyICRuZXh0ID0gJCh0aGlzKS5jbG9zZXN0KCd0cicpLm5leHQoKS5maW5kKCcuZWRpdGFibGUnKTtcclxuICAgICAgICAgICAgICAgIGlmICgkKCcjYXV0b29wZW4nKS5pcygnOmNoZWNrZWQnKSkge1xyXG4gICAgICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICRuZXh0LmVkaXRhYmxlKCdzaG93Jyk7XHJcbiAgICAgICAgICAgICAgICAgICAgfSwgMzAwKTtcclxuICAgICAgICAgICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICAgICAgICAgJG5leHQuZm9jdXMoKTtcclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICAvLyBUQUJMRVxyXG4gICAgICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4gICAgICAgICQoJyN1c2VycyBhJykuZWRpdGFibGUoe1xyXG4gICAgICAgICAgICB0eXBlOiAndGV4dCcsXHJcbiAgICAgICAgICAgIG5hbWU6ICd1c2VybmFtZScsXHJcbiAgICAgICAgICAgIHRpdGxlOiAnRW50ZXIgdXNlcm5hbWUnLFxyXG4gICAgICAgICAgICBtb2RlOiAnaW5saW5lJ1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLyoqPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XHJcbiAqIE1vZHVsZTogZ21hcC5qc1xyXG4gKiBJbml0IEdvb2dsZSBNYXAgcGx1Z2luXHJcbiA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0qL1xyXG5cclxuKGZ1bmN0aW9uKCkge1xyXG4gICAgJ3VzZSBzdHJpY3QnO1xyXG5cclxuICAgICQoaW5pdEdvb2dsZU1hcHMpO1xyXG5cclxuICAgIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuICAgIC8vIE1hcCBTdHlsZSBkZWZpbml0aW9uXHJcbiAgICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcbiAgICAvLyBHZXQgbW9yZSBzdHlsZXMgZnJvbSBodHRwOi8vc25henp5bWFwcy5jb20vc3R5bGUvMjkvbGlnaHQtbW9ub2Nocm9tZVxyXG4gICAgLy8gLSBKdXN0IHJlcGxhY2UgYW5kIGFzc2lnbiB0byAnTWFwU3R5bGVzJyB0aGUgbmV3IHN0eWxlIGFycmF5XHJcbiAgICB2YXIgTWFwU3R5bGVzID0gW3sgZmVhdHVyZVR5cGU6ICd3YXRlcicsIHN0eWxlcnM6IFt7IHZpc2liaWxpdHk6ICdvbicgfSwgeyBjb2xvcjogJyNiZGQxZjknIH1dIH0sIHsgZmVhdHVyZVR5cGU6ICdhbGwnLCBlbGVtZW50VHlwZTogJ2xhYmVscy50ZXh0LmZpbGwnLCBzdHlsZXJzOiBbeyBjb2xvcjogJyMzMzQxNjUnIH1dIH0sIHsgZmVhdHVyZVR5cGU6ICdsYW5kc2NhcGUnLCBzdHlsZXJzOiBbeyBjb2xvcjogJyNlOWViZjEnIH1dIH0sIHsgZmVhdHVyZVR5cGU6ICdyb2FkLmhpZ2h3YXknLCBlbGVtZW50VHlwZTogJ2dlb21ldHJ5Jywgc3R5bGVyczogW3sgY29sb3I6ICcjYzVjNmM2JyB9XSB9LCB7IGZlYXR1cmVUeXBlOiAncm9hZC5hcnRlcmlhbCcsIGVsZW1lbnRUeXBlOiAnZ2VvbWV0cnknLCBzdHlsZXJzOiBbeyBjb2xvcjogJyNmZmYnIH1dIH0sIHsgZmVhdHVyZVR5cGU6ICdyb2FkLmxvY2FsJywgZWxlbWVudFR5cGU6ICdnZW9tZXRyeScsIHN0eWxlcnM6IFt7IGNvbG9yOiAnI2ZmZicgfV0gfSwgeyBmZWF0dXJlVHlwZTogJ3RyYW5zaXQnLCBlbGVtZW50VHlwZTogJ2dlb21ldHJ5Jywgc3R5bGVyczogW3sgY29sb3I6ICcjZDhkYmUwJyB9XSB9LCB7IGZlYXR1cmVUeXBlOiAncG9pJywgZWxlbWVudFR5cGU6ICdnZW9tZXRyeScsIHN0eWxlcnM6IFt7IGNvbG9yOiAnI2NmZDVlMCcgfV0gfSwgeyBmZWF0dXJlVHlwZTogJ2FkbWluaXN0cmF0aXZlJywgc3R5bGVyczogW3sgdmlzaWJpbGl0eTogJ29uJyB9LCB7IGxpZ2h0bmVzczogMzMgfV0gfSwgeyBmZWF0dXJlVHlwZTogJ3BvaS5wYXJrJywgZWxlbWVudFR5cGU6ICdsYWJlbHMnLCBzdHlsZXJzOiBbeyB2aXNpYmlsaXR5OiAnb24nIH0sIHsgbGlnaHRuZXNzOiAyMCB9XSB9LCB7IGZlYXR1cmVUeXBlOiAncm9hZCcsIHN0eWxlcnM6IFt7IGNvbG9yOiAnI2Q4ZGJlMCcsIGxpZ2h0bmVzczogMjAgfV0gfV07XHJcblxyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRHb29nbGVNYXBzKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4uZ01hcCkgcmV0dXJuO1xyXG5cclxuICAgICAgICB2YXIgbWFwU2VsZWN0b3IgPSAnW2RhdGEtZ21hcF0nO1xyXG4gICAgICAgIHZhciBnTWFwUmVmcyA9IFtdO1xyXG5cclxuICAgICAgICAkKG1hcFNlbGVjdG9yKS5lYWNoKGZ1bmN0aW9uKCkge1xyXG5cclxuICAgICAgICAgICAgdmFyICR0aGlzID0gJCh0aGlzKSxcclxuICAgICAgICAgICAgICAgIGFkZHJlc3NlcyA9ICR0aGlzLmRhdGEoJ2FkZHJlc3MnKSAmJiAkdGhpcy5kYXRhKCdhZGRyZXNzJykuc3BsaXQoJzsnKSxcclxuICAgICAgICAgICAgICAgIHRpdGxlcyA9ICR0aGlzLmRhdGEoJ3RpdGxlJykgJiYgJHRoaXMuZGF0YSgndGl0bGUnKS5zcGxpdCgnOycpLFxyXG4gICAgICAgICAgICAgICAgem9vbSA9ICR0aGlzLmRhdGEoJ3pvb20nKSB8fCAxNCxcclxuICAgICAgICAgICAgICAgIG1hcHR5cGUgPSAkdGhpcy5kYXRhKCdtYXB0eXBlJykgfHwgJ1JPQURNQVAnLCAvLyBvciAnVEVSUkFJTidcclxuICAgICAgICAgICAgICAgIG1hcmtlcnMgPSBbXTtcclxuXHJcbiAgICAgICAgICAgIGlmIChhZGRyZXNzZXMpIHtcclxuICAgICAgICAgICAgICAgIGZvciAodmFyIGEgaW4gYWRkcmVzc2VzKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKHR5cGVvZiBhZGRyZXNzZXNbYV0gPT0gJ3N0cmluZycpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgbWFya2Vycy5wdXNoKHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGFkZHJlc3M6IGFkZHJlc3Nlc1thXSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGh0bWw6ICh0aXRsZXMgJiYgdGl0bGVzW2FdKSB8fCAnJyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHBvcHVwOiB0cnVlIC8qIEFsd2F5cyBwb3B1cCAqL1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgICAgICAgdmFyIG9wdGlvbnMgPSB7XHJcbiAgICAgICAgICAgICAgICAgICAgY29udHJvbHM6IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgcGFuQ29udHJvbDogdHJ1ZSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgem9vbUNvbnRyb2w6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIG1hcFR5cGVDb250cm9sOiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBzY2FsZUNvbnRyb2w6IHRydWUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHN0cmVldFZpZXdDb250cm9sOiB0cnVlLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBvdmVydmlld01hcENvbnRyb2w6IHRydWVcclxuICAgICAgICAgICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAgICAgICAgIHNjcm9sbHdoZWVsOiBmYWxzZSxcclxuICAgICAgICAgICAgICAgICAgICBtYXB0eXBlOiBtYXB0eXBlLFxyXG4gICAgICAgICAgICAgICAgICAgIG1hcmtlcnM6IG1hcmtlcnMsXHJcbiAgICAgICAgICAgICAgICAgICAgem9vbTogem9vbVxyXG4gICAgICAgICAgICAgICAgICAgIC8vIE1vcmUgb3B0aW9ucyBodHRwczovL2dpdGh1Yi5jb20vbWFyaW9lc3RyYWRhL2pRdWVyeS1nTWFwXHJcbiAgICAgICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgICAgIHZhciBnTWFwID0gJHRoaXMuZ01hcChvcHRpb25zKTtcclxuXHJcbiAgICAgICAgICAgICAgICB2YXIgcmVmID0gZ01hcC5kYXRhKCdnTWFwLnJlZmVyZW5jZScpO1xyXG4gICAgICAgICAgICAgICAgLy8gc2F2ZSBpbiB0aGUgbWFwIHJlZmVyZW5jZXMgbGlzdFxyXG4gICAgICAgICAgICAgICAgZ01hcFJlZnMucHVzaChyZWYpO1xyXG5cclxuICAgICAgICAgICAgICAgIC8vIHNldCB0aGUgc3R5bGVzXHJcbiAgICAgICAgICAgICAgICBpZiAoJHRoaXMuZGF0YSgnc3R5bGVkJykgIT09IHVuZGVmaW5lZCkge1xyXG5cclxuICAgICAgICAgICAgICAgICAgICByZWYuc2V0T3B0aW9ucyh7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHN0eWxlczogTWFwU3R5bGVzXHJcbiAgICAgICAgICAgICAgICAgICAgfSk7XHJcblxyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9XHJcblxyXG4gICAgICAgIH0pOyAvL2VhY2hcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIGpWZWN0b3JNYXBcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgJChpbml0VmVjdG9yTWFwKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0VmVjdG9yTWFwKCkge1xyXG5cclxuICAgICAgICB2YXIgZWxlbWVudCA9ICQoJ1tkYXRhLXZlY3Rvci1tYXBdJyk7XHJcblxyXG4gICAgICAgIHZhciBzZXJpZXNEYXRhID0ge1xyXG4gICAgICAgICAgICAnQ0EnOiAxMTEwMCwgLy8gQ2FuYWRhXHJcbiAgICAgICAgICAgICdERSc6IDI1MTAsIC8vIEdlcm1hbnlcclxuICAgICAgICAgICAgJ0ZSJzogMzcxMCwgLy8gRnJhbmNlXHJcbiAgICAgICAgICAgICdBVSc6IDU3MTAsIC8vIEF1c3RyYWxpYVxyXG4gICAgICAgICAgICAnR0InOiA4MzEwLCAvLyBHcmVhdCBCcml0YWluXHJcbiAgICAgICAgICAgICdSVSc6IDkzMTAsIC8vIFJ1c3NpYVxyXG4gICAgICAgICAgICAnQlInOiA2NjEwLCAvLyBCcmF6aWxcclxuICAgICAgICAgICAgJ0lOJzogNzgxMCwgLy8gSW5kaWFcclxuICAgICAgICAgICAgJ0NOJzogNDMxMCwgLy8gQ2hpbmFcclxuICAgICAgICAgICAgJ1VTJzogODM5LCAvLyBVU0FcclxuICAgICAgICAgICAgJ1NBJzogNDEwIC8vIFNhdWRpIEFyYWJpYVxyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIHZhciBtYXJrZXJzRGF0YSA9IFtcclxuICAgICAgICAgICAgeyBsYXRMbmc6IFs0MS45MCwgMTIuNDVdLCBuYW1lOiAnVmF0aWNhbiBDaXR5JyB9LFxyXG4gICAgICAgICAgICB7IGxhdExuZzogWzQzLjczLCA3LjQxXSwgbmFtZTogJ01vbmFjbycgfSxcclxuICAgICAgICAgICAgeyBsYXRMbmc6IFstMC41MiwgMTY2LjkzXSwgbmFtZTogJ05hdXJ1JyB9LFxyXG4gICAgICAgICAgICB7IGxhdExuZzogWy04LjUxLCAxNzkuMjFdLCBuYW1lOiAnVHV2YWx1JyB9LFxyXG4gICAgICAgICAgICB7IGxhdExuZzogWzcuMTEsIDE3MS4wNl0sIG5hbWU6ICdNYXJzaGFsbCBJc2xhbmRzJyB9LFxyXG4gICAgICAgICAgICB7IGxhdExuZzogWzE3LjMsIC02Mi43M10sIG5hbWU6ICdTYWludCBLaXR0cyBhbmQgTmV2aXMnIH0sXHJcbiAgICAgICAgICAgIHsgbGF0TG5nOiBbMy4yLCA3My4yMl0sIG5hbWU6ICdNYWxkaXZlcycgfSxcclxuICAgICAgICAgICAgeyBsYXRMbmc6IFszNS44OCwgMTQuNV0sIG5hbWU6ICdNYWx0YScgfSxcclxuICAgICAgICAgICAgeyBsYXRMbmc6IFs0MS4wLCAtNzEuMDZdLCBuYW1lOiAnTmV3IEVuZ2xhbmQnIH0sXHJcbiAgICAgICAgICAgIHsgbGF0TG5nOiBbMTIuMDUsIC02MS43NV0sIG5hbWU6ICdHcmVuYWRhJyB9LFxyXG4gICAgICAgICAgICB7IGxhdExuZzogWzEzLjE2LCAtNTkuNTVdLCBuYW1lOiAnQmFyYmFkb3MnIH0sXHJcbiAgICAgICAgICAgIHsgbGF0TG5nOiBbMTcuMTEsIC02MS44NV0sIG5hbWU6ICdBbnRpZ3VhIGFuZCBCYXJidWRhJyB9LFxyXG4gICAgICAgICAgICB7IGxhdExuZzogWy00LjYxLCA1NS40NV0sIG5hbWU6ICdTZXljaGVsbGVzJyB9LFxyXG4gICAgICAgICAgICB7IGxhdExuZzogWzcuMzUsIDEzNC40Nl0sIG5hbWU6ICdQYWxhdScgfSxcclxuICAgICAgICAgICAgeyBsYXRMbmc6IFs0Mi41LCAxLjUxXSwgbmFtZTogJ0FuZG9ycmEnIH1cclxuICAgICAgICBdO1xyXG5cclxuICAgICAgICBuZXcgVmVjdG9yTWFwKGVsZW1lbnQsIHNlcmllc0RhdGEsIG1hcmtlcnNEYXRhKTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIEpWRUNUT1IgTUFQXHJcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXHJcblxyXG4oZnVuY3Rpb24oKSB7XHJcbiAgICAndXNlIHN0cmljdCc7XHJcblxyXG4gICAgLy8gQWxsb3cgR2xvYmFsIGFjY2Vzc1xyXG4gICAgd2luZG93LlZlY3Rvck1hcCA9IFZlY3Rvck1hcFxyXG5cclxuICAgIHZhciBkZWZhdWx0Q29sb3JzID0ge1xyXG4gICAgICAgIG1hcmtlckNvbG9yOiAnIzIzYjdlNScsIC8vIHRoZSBtYXJrZXIgcG9pbnRzXHJcbiAgICAgICAgYmdDb2xvcjogJ3RyYW5zcGFyZW50JywgLy8gdGhlIGJhY2tncm91bmRcclxuICAgICAgICBzY2FsZUNvbG9yczogWycjODc4YzlhJ10sIC8vIHRoZSBjb2xvciBvZiB0aGUgcmVnaW9uIGluIHRoZSBzZXJpZVxyXG4gICAgICAgIHJlZ2lvbkZpbGw6ICcjYmJiZWM2JyAvLyB0aGUgYmFzZSByZWdpb24gY29sb3JcclxuICAgIH07XHJcblxyXG4gICAgZnVuY3Rpb24gVmVjdG9yTWFwKGVsZW1lbnQsIHNlcmllc0RhdGEsIG1hcmtlcnNEYXRhKSB7XHJcblxyXG4gICAgICAgIGlmICghZWxlbWVudCB8fCAhZWxlbWVudC5sZW5ndGgpIHJldHVybjtcclxuXHJcbiAgICAgICAgdmFyIGF0dHJzID0gZWxlbWVudC5kYXRhKCksXHJcbiAgICAgICAgICAgIG1hcEhlaWdodCA9IGF0dHJzLmhlaWdodCB8fCAnMzAwJyxcclxuICAgICAgICAgICAgb3B0aW9ucyA9IHtcclxuICAgICAgICAgICAgICAgIG1hcmtlckNvbG9yOiBhdHRycy5tYXJrZXJDb2xvciB8fCBkZWZhdWx0Q29sb3JzLm1hcmtlckNvbG9yLFxyXG4gICAgICAgICAgICAgICAgYmdDb2xvcjogYXR0cnMuYmdDb2xvciB8fCBkZWZhdWx0Q29sb3JzLmJnQ29sb3IsXHJcbiAgICAgICAgICAgICAgICBzY2FsZTogYXR0cnMuc2NhbGUgfHwgMSxcclxuICAgICAgICAgICAgICAgIHNjYWxlQ29sb3JzOiBhdHRycy5zY2FsZUNvbG9ycyB8fCBkZWZhdWx0Q29sb3JzLnNjYWxlQ29sb3JzLFxyXG4gICAgICAgICAgICAgICAgcmVnaW9uRmlsbDogYXR0cnMucmVnaW9uRmlsbCB8fCBkZWZhdWx0Q29sb3JzLnJlZ2lvbkZpbGwsXHJcbiAgICAgICAgICAgICAgICBtYXBOYW1lOiBhdHRycy5tYXBOYW1lIHx8ICd3b3JsZF9taWxsX2VuJ1xyXG4gICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICBlbGVtZW50LmNzcygnaGVpZ2h0JywgbWFwSGVpZ2h0KTtcclxuXHJcbiAgICAgICAgaW5pdChlbGVtZW50LCBvcHRpb25zLCBzZXJpZXNEYXRhLCBtYXJrZXJzRGF0YSk7XHJcblxyXG4gICAgICAgIGZ1bmN0aW9uIGluaXQoJGVsZW1lbnQsIG9wdHMsIHNlcmllcywgbWFya2Vycykge1xyXG5cclxuICAgICAgICAgICAgJGVsZW1lbnQudmVjdG9yTWFwKHtcclxuICAgICAgICAgICAgICAgIG1hcDogb3B0cy5tYXBOYW1lLFxyXG4gICAgICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiBvcHRzLmJnQ29sb3IsXHJcbiAgICAgICAgICAgICAgICB6b29tTWluOiAxLFxyXG4gICAgICAgICAgICAgICAgem9vbU1heDogOCxcclxuICAgICAgICAgICAgICAgIHpvb21PblNjcm9sbDogZmFsc2UsXHJcbiAgICAgICAgICAgICAgICByZWdpb25TdHlsZToge1xyXG4gICAgICAgICAgICAgICAgICAgIGluaXRpYWw6IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgJ2ZpbGwnOiBvcHRzLnJlZ2lvbkZpbGwsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICdmaWxsLW9wYWNpdHknOiAxLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAnc3Ryb2tlJzogJ25vbmUnLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAnc3Ryb2tlLXdpZHRoJzogMS41LFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAnc3Ryb2tlLW9wYWNpdHknOiAxXHJcbiAgICAgICAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICAgICAgICBob3Zlcjoge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAnZmlsbC1vcGFjaXR5JzogMC44XHJcbiAgICAgICAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICAgICAgICBzZWxlY3RlZDoge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBmaWxsOiAnYmx1ZSdcclxuICAgICAgICAgICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAgICAgICAgIHNlbGVjdGVkSG92ZXI6IHt9XHJcbiAgICAgICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAgICAgZm9jdXNPbjogeyB4OiAwLjQsIHk6IDAuNiwgc2NhbGU6IG9wdHMuc2NhbGUgfSxcclxuICAgICAgICAgICAgICAgIG1hcmtlclN0eWxlOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgaW5pdGlhbDoge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBmaWxsOiBvcHRzLm1hcmtlckNvbG9yLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBzdHJva2U6IG9wdHMubWFya2VyQ29sb3JcclxuICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAgICAgb25SZWdpb25MYWJlbFNob3c6IGZ1bmN0aW9uKGUsIGVsLCBjb2RlKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNlcmllcyAmJiBzZXJpZXNbY29kZV0pXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGVsLmh0bWwoZWwuaHRtbCgpICsgJzogJyArIHNlcmllc1tjb2RlXSArICcgdmlzaXRvcnMnKTtcclxuICAgICAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgICAgICBtYXJrZXJzOiBtYXJrZXJzLFxyXG4gICAgICAgICAgICAgICAgc2VyaWVzOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgcmVnaW9uczogW3tcclxuICAgICAgICAgICAgICAgICAgICAgICAgdmFsdWVzOiBzZXJpZXMsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHNjYWxlOiBvcHRzLnNjYWxlQ29sb3JzLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBub3JtYWxpemVGdW5jdGlvbjogJ3BvbHlub21pYWwnXHJcbiAgICAgICAgICAgICAgICAgICAgfV1cclxuICAgICAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIH0pO1xyXG5cclxuICAgICAgICB9IC8vIGVuZCBpbml0XHJcbiAgICB9O1xyXG5cclxufSkoKTsiLCIvKipcclxuICogVXNlZCBmb3IgdXNlciBwYWdlc1xyXG4gKiBMb2dpbiBhbmQgUmVnaXN0ZXJcclxuICovXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRQYXJzbGV5Rm9yUGFnZXMpXHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdFBhcnNsZXlGb3JQYWdlcygpIHtcclxuXHJcbiAgICAgICAgLy8gUGFyc2xleSBvcHRpb25zIHNldHVwIGZvciBib290c3RyYXAgdmFsaWRhdGlvbiBjbGFzc2VzXHJcbiAgICAgICAgdmFyIHBhcnNsZXlPcHRpb25zID0ge1xyXG4gICAgICAgICAgICBlcnJvckNsYXNzOiAnaXMtaW52YWxpZCcsXHJcbiAgICAgICAgICAgIHN1Y2Nlc3NDbGFzczogJ2lzLXZhbGlkJyxcclxuICAgICAgICAgICAgY2xhc3NIYW5kbGVyOiBmdW5jdGlvbihQYXJzbGV5RmllbGQpIHtcclxuICAgICAgICAgICAgICAgIHZhciBlbCA9IFBhcnNsZXlGaWVsZC4kZWxlbWVudC5wYXJlbnRzKCcuZm9ybS1ncm91cCcpLmZpbmQoJ2lucHV0Jyk7XHJcbiAgICAgICAgICAgICAgICBpZiAoIWVsLmxlbmd0aCkgLy8gc3VwcG9ydCBjdXN0b20gY2hlY2tib3hcclxuICAgICAgICAgICAgICAgICAgICBlbCA9IFBhcnNsZXlGaWVsZC4kZWxlbWVudC5wYXJlbnRzKCcuYy1jaGVja2JveCcpLmZpbmQoJ2xhYmVsJyk7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gZWw7XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGVycm9yc0NvbnRhaW5lcjogZnVuY3Rpb24oUGFyc2xleUZpZWxkKSB7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gUGFyc2xleUZpZWxkLiRlbGVtZW50LnBhcmVudHMoJy5mb3JtLWdyb3VwJyk7XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIGVycm9yc1dyYXBwZXI6ICc8ZGl2IGNsYXNzPVwidGV4dC1oZWxwXCI+JyxcclxuICAgICAgICAgICAgZXJyb3JUZW1wbGF0ZTogJzxkaXY+PC9kaXY+J1xyXG4gICAgICAgIH07XHJcblxyXG4gICAgICAgIC8vIExvZ2luIGZvcm0gdmFsaWRhdGlvbiB3aXRoIFBhcnNsZXlcclxuICAgICAgICB2YXIgbG9naW5Gb3JtID0gJChcIiNsb2dpbkZvcm1cIik7XHJcbiAgICAgICAgaWYgKGxvZ2luRm9ybS5sZW5ndGgpXHJcbiAgICAgICAgICAgIGxvZ2luRm9ybS5wYXJzbGV5KHBhcnNsZXlPcHRpb25zKTtcclxuXHJcbiAgICAgICAgLy8gUmVnaXN0ZXIgZm9ybSB2YWxpZGF0aW9uIHdpdGggUGFyc2xleVxyXG4gICAgICAgIHZhciByZWdpc3RlckZvcm0gPSAkKFwiI3JlZ2lzdGVyRm9ybVwiKTtcclxuICAgICAgICBpZiAocmVnaXN0ZXJGb3JtLmxlbmd0aClcclxuICAgICAgICAgICAgcmVnaXN0ZXJGb3JtLnBhcnNsZXkocGFyc2xleU9wdGlvbnMpO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gQk9PVEdSSURcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRCb290Z3JpZCk7XHJcblxyXG4gICAgZnVuY3Rpb24gaW5pdEJvb3RncmlkKCkge1xyXG5cclxuICAgICAgICBpZiAoISQuZm4uYm9vdGdyaWQpIHJldHVybjtcclxuXHJcbiAgICAgICAgJCgnI2Jvb3RncmlkLWJhc2ljJykuYm9vdGdyaWQoe1xyXG4gICAgICAgICAgICB0ZW1wbGF0ZXM6IHtcclxuICAgICAgICAgICAgICAgIC8vIHRlbXBsYXRlcyBmb3IgQlM0XHJcbiAgICAgICAgICAgICAgICBhY3Rpb25CdXR0b246ICc8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnlcIiB0eXBlPVwiYnV0dG9uXCIgdGl0bGU9XCJ7e2N0eC50ZXh0fX1cIj57e2N0eC5jb250ZW50fX08L2J1dHRvbj4nLFxyXG4gICAgICAgICAgICAgICAgYWN0aW9uRHJvcERvd246ICc8ZGl2IGNsYXNzPVwie3tjc3MuZHJvcERvd25NZW51fX1cIj48YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnkgZHJvcGRvd24tdG9nZ2xlIGRyb3Bkb3duLXRvZ2dsZS1ub2NhcmV0XCIgdHlwZT1cImJ1dHRvblwiIGRhdGEtdG9nZ2xlPVwiZHJvcGRvd25cIj48c3BhbiBjbGFzcz1cInt7Y3NzLmRyb3BEb3duTWVudVRleHR9fVwiPnt7Y3R4LmNvbnRlbnR9fTwvc3Bhbj48L2J1dHRvbj48dWwgY2xhc3M9XCJ7e2Nzcy5kcm9wRG93bk1lbnVJdGVtc319XCIgcm9sZT1cIm1lbnVcIj48L3VsPjwvZGl2PicsXHJcbiAgICAgICAgICAgICAgICBhY3Rpb25Ecm9wRG93bkl0ZW06ICc8bGkgY2xhc3M9XCJkcm9wZG93bi1pdGVtXCI+PGEgaHJlZj1cIlwiIGRhdGEtYWN0aW9uPVwie3tjdHguYWN0aW9ufX1cIiBjbGFzcz1cImRyb3Bkb3duLWxpbmsge3tjc3MuZHJvcERvd25JdGVtQnV0dG9ufX1cIj57e2N0eC50ZXh0fX08L2E+PC9saT4nLFxyXG4gICAgICAgICAgICAgICAgYWN0aW9uRHJvcERvd25DaGVja2JveEl0ZW06ICc8bGkgY2xhc3M9XCJkcm9wZG93bi1pdGVtXCI+PGxhYmVsIGNsYXNzPVwiZHJvcGRvd24taXRlbSBwLTBcIj48aW5wdXQgbmFtZT1cInt7Y3R4Lm5hbWV9fVwiIHR5cGU9XCJjaGVja2JveFwiIHZhbHVlPVwiMVwiIGNsYXNzPVwie3tjc3MuZHJvcERvd25JdGVtQ2hlY2tib3h9fVwiIHt7Y3R4LmNoZWNrZWR9fSAvPiB7e2N0eC5sYWJlbH19PC9sYWJlbD48L2xpPicsXHJcbiAgICAgICAgICAgICAgICBwYWdpbmF0aW9uSXRlbTogJzxsaSBjbGFzcz1cInBhZ2UtaXRlbSB7e2N0eC5jc3N9fVwiPjxhIGhyZWY9XCJcIiBkYXRhLXBhZ2U9XCJ7e2N0eC5wYWdlfX1cIiBjbGFzcz1cInBhZ2UtbGluayB7e2Nzcy5wYWdpbmF0aW9uQnV0dG9ufX1cIj57e2N0eC50ZXh0fX08L2E+PC9saT4nLFxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgICQoJyNib290Z3JpZC1zZWxlY3Rpb24nKS5ib290Z3JpZCh7XHJcbiAgICAgICAgICAgIHNlbGVjdGlvbjogdHJ1ZSxcclxuICAgICAgICAgICAgbXVsdGlTZWxlY3Q6IHRydWUsXHJcbiAgICAgICAgICAgIHJvd1NlbGVjdDogdHJ1ZSxcclxuICAgICAgICAgICAga2VlcFNlbGVjdGlvbjogdHJ1ZSxcclxuICAgICAgICAgICAgdGVtcGxhdGVzOiB7XHJcbiAgICAgICAgICAgICAgICBzZWxlY3Q6XHJcbiAgICAgICAgICAgICAgICAgICAgJzxkaXYgY2xhc3M9XCJjdXN0b20tY29udHJvbCBjdXN0b20tY2hlY2tib3hcIj4nICtcclxuICAgICAgICAgICAgICAgICAgICAgICc8aW5wdXQgdHlwZT1cInt7Y3R4LnR5cGV9fVwiIGNsYXNzPVwiY3VzdG9tLWNvbnRyb2wtaW5wdXQge3tjc3Muc2VsZWN0Qm94fX1cIiBpZD1cImN1c3RvbUNoZWNrMVwiIHZhbHVlPVwie3tjdHgudmFsdWV9fVwiIHt7Y3R4LmNoZWNrZWR9fT4nICtcclxuICAgICAgICAgICAgICAgICAgICAgICc8bGFiZWwgY2xhc3M9XCJjdXN0b20tY29udHJvbC1sYWJlbFwiIGZvcj1cImN1c3RvbUNoZWNrMVwiPjwvbGFiZWw+JyArXHJcbiAgICAgICAgICAgICAgICAgICAgJzwvZGl2PidcclxuICAgICAgICAgICAgICAgICxcclxuICAgICAgICAgICAgICAgIC8vIHRlbXBsYXRlcyBmb3IgQlM0XHJcbiAgICAgICAgICAgICAgICBhY3Rpb25CdXR0b246ICc8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnlcIiB0eXBlPVwiYnV0dG9uXCIgdGl0bGU9XCJ7e2N0eC50ZXh0fX1cIj57e2N0eC5jb250ZW50fX08L2J1dHRvbj4nLFxyXG4gICAgICAgICAgICAgICAgYWN0aW9uRHJvcERvd246ICc8ZGl2IGNsYXNzPVwie3tjc3MuZHJvcERvd25NZW51fX1cIj48YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnkgZHJvcGRvd24tdG9nZ2xlIGRyb3Bkb3duLXRvZ2dsZS1ub2NhcmV0XCIgdHlwZT1cImJ1dHRvblwiIGRhdGEtdG9nZ2xlPVwiZHJvcGRvd25cIj48c3BhbiBjbGFzcz1cInt7Y3NzLmRyb3BEb3duTWVudVRleHR9fVwiPnt7Y3R4LmNvbnRlbnR9fTwvc3Bhbj48L2J1dHRvbj48dWwgY2xhc3M9XCJ7e2Nzcy5kcm9wRG93bk1lbnVJdGVtc319XCIgcm9sZT1cIm1lbnVcIj48L3VsPjwvZGl2PicsXHJcbiAgICAgICAgICAgICAgICBhY3Rpb25Ecm9wRG93bkl0ZW06ICc8bGkgY2xhc3M9XCJkcm9wZG93bi1pdGVtXCI+PGEgaHJlZj1cIlwiIGRhdGEtYWN0aW9uPVwie3tjdHguYWN0aW9ufX1cIiBjbGFzcz1cImRyb3Bkb3duLWxpbmsge3tjc3MuZHJvcERvd25JdGVtQnV0dG9ufX1cIj57e2N0eC50ZXh0fX08L2E+PC9saT4nLFxyXG4gICAgICAgICAgICAgICAgYWN0aW9uRHJvcERvd25DaGVja2JveEl0ZW06ICc8bGkgY2xhc3M9XCJkcm9wZG93bi1pdGVtXCI+PGxhYmVsIGNsYXNzPVwiZHJvcGRvd24taXRlbSBwLTBcIj48aW5wdXQgbmFtZT1cInt7Y3R4Lm5hbWV9fVwiIHR5cGU9XCJjaGVja2JveFwiIHZhbHVlPVwiMVwiIGNsYXNzPVwie3tjc3MuZHJvcERvd25JdGVtQ2hlY2tib3h9fVwiIHt7Y3R4LmNoZWNrZWR9fSAvPiB7e2N0eC5sYWJlbH19PC9sYWJlbD48L2xpPicsXHJcbiAgICAgICAgICAgICAgICBwYWdpbmF0aW9uSXRlbTogJzxsaSBjbGFzcz1cInBhZ2UtaXRlbSB7e2N0eC5jc3N9fVwiPjxhIGhyZWY9XCJcIiBkYXRhLXBhZ2U9XCJ7e2N0eC5wYWdlfX1cIiBjbGFzcz1cInBhZ2UtbGluayB7e2Nzcy5wYWdpbmF0aW9uQnV0dG9ufX1cIj57e2N0eC50ZXh0fX08L2E+PC9saT4nLFxyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgfSk7XHJcblxyXG4gICAgICAgIHZhciBncmlkID0gJCgnI2Jvb3RncmlkLWNvbW1hbmQnKS5ib290Z3JpZCh7XHJcbiAgICAgICAgICAgIGZvcm1hdHRlcnM6IHtcclxuICAgICAgICAgICAgICAgIGNvbW1hbmRzOiBmdW5jdGlvbihjb2x1bW4sIHJvdykge1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiAnPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4gYnRuLXNtIGJ0bi1pbmZvIG1yLTIgY29tbWFuZC1lZGl0XCIgZGF0YS1yb3ctaWQ9XCInICsgcm93LmlkICsgJ1wiPjxlbSBjbGFzcz1cImZhIGZhLWVkaXQgZmEtZndcIj48L2VtPjwvYnV0dG9uPicgK1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAnPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4gYnRuLXNtIGJ0bi1kYW5nZXIgY29tbWFuZC1kZWxldGVcIiBkYXRhLXJvdy1pZD1cIicgKyByb3cuaWQgKyAnXCI+PGVtIGNsYXNzPVwiZmEgZmEtdHJhc2ggZmEtZndcIj48L2VtPjwvYnV0dG9uPic7XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIHRlbXBsYXRlczoge1xyXG4gICAgICAgICAgICAgICAgLy8gdGVtcGxhdGVzIGZvciBCUzRcclxuICAgICAgICAgICAgICAgIGFjdGlvbkJ1dHRvbjogJzxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeVwiIHR5cGU9XCJidXR0b25cIiB0aXRsZT1cInt7Y3R4LnRleHR9fVwiPnt7Y3R4LmNvbnRlbnR9fTwvYnV0dG9uPicsXHJcbiAgICAgICAgICAgICAgICBhY3Rpb25Ecm9wRG93bjogJzxkaXYgY2xhc3M9XCJ7e2Nzcy5kcm9wRG93bk1lbnV9fVwiPjxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeSBkcm9wZG93bi10b2dnbGUgZHJvcGRvd24tdG9nZ2xlLW5vY2FyZXRcIiB0eXBlPVwiYnV0dG9uXCIgZGF0YS10b2dnbGU9XCJkcm9wZG93blwiPjxzcGFuIGNsYXNzPVwie3tjc3MuZHJvcERvd25NZW51VGV4dH19XCI+e3tjdHguY29udGVudH19PC9zcGFuPjwvYnV0dG9uPjx1bCBjbGFzcz1cInt7Y3NzLmRyb3BEb3duTWVudUl0ZW1zfX1cIiByb2xlPVwibWVudVwiPjwvdWw+PC9kaXY+JyxcclxuICAgICAgICAgICAgICAgIGFjdGlvbkRyb3BEb3duSXRlbTogJzxsaSBjbGFzcz1cImRyb3Bkb3duLWl0ZW1cIj48YSBocmVmPVwiXCIgZGF0YS1hY3Rpb249XCJ7e2N0eC5hY3Rpb259fVwiIGNsYXNzPVwiZHJvcGRvd24tbGluayB7e2Nzcy5kcm9wRG93bkl0ZW1CdXR0b259fVwiPnt7Y3R4LnRleHR9fTwvYT48L2xpPicsXHJcbiAgICAgICAgICAgICAgICBhY3Rpb25Ecm9wRG93bkNoZWNrYm94SXRlbTogJzxsaSBjbGFzcz1cImRyb3Bkb3duLWl0ZW1cIj48bGFiZWwgY2xhc3M9XCJkcm9wZG93bi1pdGVtIHAtMFwiPjxpbnB1dCBuYW1lPVwie3tjdHgubmFtZX19XCIgdHlwZT1cImNoZWNrYm94XCIgdmFsdWU9XCIxXCIgY2xhc3M9XCJ7e2Nzcy5kcm9wRG93bkl0ZW1DaGVja2JveH19XCIge3tjdHguY2hlY2tlZH19IC8+IHt7Y3R4LmxhYmVsfX08L2xhYmVsPjwvbGk+JyxcclxuICAgICAgICAgICAgICAgIHBhZ2luYXRpb25JdGVtOiAnPGxpIGNsYXNzPVwicGFnZS1pdGVtIHt7Y3R4LmNzc319XCI+PGEgaHJlZj1cIlwiIGRhdGEtcGFnZT1cInt7Y3R4LnBhZ2V9fVwiIGNsYXNzPVwicGFnZS1saW5rIHt7Y3NzLnBhZ2luYXRpb25CdXR0b259fVwiPnt7Y3R4LnRleHR9fTwvYT48L2xpPicsXHJcbiAgICAgICAgICAgIH1cclxuICAgICAgICB9KS5vbignbG9hZGVkLnJzLmpxdWVyeS5ib290Z3JpZCcsIGZ1bmN0aW9uKCkge1xyXG4gICAgICAgICAgICAvKiBFeGVjdXRlcyBhZnRlciBkYXRhIGlzIGxvYWRlZCBhbmQgcmVuZGVyZWQgKi9cclxuICAgICAgICAgICAgZ3JpZC5maW5kKCcuY29tbWFuZC1lZGl0Jykub24oJ2NsaWNrJywgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnWW91IHByZXNzZWQgZWRpdCBvbiByb3c6ICcgKyAkKHRoaXMpLmRhdGEoJ3Jvdy1pZCcpKTtcclxuICAgICAgICAgICAgfSkuZW5kKCkuZmluZCgnLmNvbW1hbmQtZGVsZXRlJykub24oJ2NsaWNrJywgZnVuY3Rpb24oKSB7XHJcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZygnWW91IHByZXNzZWQgZGVsZXRlIG9uIHJvdzogJyArICQodGhpcykuZGF0YSgncm93LWlkJykpO1xyXG4gICAgICAgICAgICB9KTtcclxuICAgICAgICB9KTtcclxuXHJcbiAgICB9XHJcblxyXG59KSgpOyIsIi8vIERBVEFUQUJMRVNcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXREYXRhdGFibGVzKTtcclxuXHJcbiAgICBmdW5jdGlvbiBpbml0RGF0YXRhYmxlcygpIHtcclxuXHJcbiAgICAgICAgaWYgKCEkLmZuLkRhdGFUYWJsZSkgcmV0dXJuO1xyXG5cclxuICAgICAgICAvLyBaZXJvIGNvbmZpZ3VyYXRpb25cclxuXHJcbiAgICAgICAgJCgnI2RhdGF0YWJsZTEnKS5EYXRhVGFibGUoe1xyXG4gICAgICAgICAgICAncGFnaW5nJzogdHJ1ZSwgLy8gVGFibGUgcGFnaW5hdGlvblxyXG4gICAgICAgICAgICAnb3JkZXJpbmcnOiB0cnVlLCAvLyBDb2x1bW4gb3JkZXJpbmdcclxuICAgICAgICAgICAgJ2luZm8nOiB0cnVlLCAvLyBCb3R0b20gbGVmdCBzdGF0dXMgdGV4dFxyXG4gICAgICAgICAgICByZXNwb25zaXZlOiB0cnVlLFxyXG4gICAgICAgICAgICAvLyBUZXh0IHRyYW5zbGF0aW9uIG9wdGlvbnNcclxuICAgICAgICAgICAgLy8gTm90ZSB0aGUgcmVxdWlyZWQga2V5d29yZHMgYmV0d2VlbiB1bmRlcnNjb3JlcyAoZS5nIF9NRU5VXylcclxuICAgICAgICAgICAgb0xhbmd1YWdlOiB7XHJcbiAgICAgICAgICAgICAgICBzU2VhcmNoOiAnPGVtIGNsYXNzPVwiZmFzIGZhLXNlYXJjaFwiPjwvZW0+JyxcclxuICAgICAgICAgICAgICAgIHNMZW5ndGhNZW51OiAnX01FTlVfIHJlY29yZHMgcGVyIHBhZ2UnLFxyXG4gICAgICAgICAgICAgICAgaW5mbzogJ1Nob3dpbmcgcGFnZSBfUEFHRV8gb2YgX1BBR0VTXycsXHJcbiAgICAgICAgICAgICAgICB6ZXJvUmVjb3JkczogJ05vdGhpbmcgZm91bmQgLSBzb3JyeScsXHJcbiAgICAgICAgICAgICAgICBpbmZvRW1wdHk6ICdObyByZWNvcmRzIGF2YWlsYWJsZScsXHJcbiAgICAgICAgICAgICAgICBpbmZvRmlsdGVyZWQ6ICcoZmlsdGVyZWQgZnJvbSBfTUFYXyB0b3RhbCByZWNvcmRzKScsXHJcbiAgICAgICAgICAgICAgICBvUGFnaW5hdGU6IHtcclxuICAgICAgICAgICAgICAgICAgICBzTmV4dDogJzxlbSBjbGFzcz1cImZhIGZhLWNhcmV0LXJpZ2h0XCI+PC9lbT4nLFxyXG4gICAgICAgICAgICAgICAgICAgIHNQcmV2aW91czogJzxlbSBjbGFzcz1cImZhIGZhLWNhcmV0LWxlZnRcIj48L2VtPidcclxuICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgfVxyXG4gICAgICAgIH0pO1xyXG5cclxuXHJcbiAgICAgICAgLy8gRmlsdGVyXHJcblxyXG4gICAgICAgICQoJyNkYXRhdGFibGUyJykuRGF0YVRhYmxlKHtcclxuICAgICAgICAgICAgJ3BhZ2luZyc6IHRydWUsIC8vIFRhYmxlIHBhZ2luYXRpb25cclxuICAgICAgICAgICAgJ29yZGVyaW5nJzogdHJ1ZSwgLy8gQ29sdW1uIG9yZGVyaW5nXHJcbiAgICAgICAgICAgICdpbmZvJzogdHJ1ZSwgLy8gQm90dG9tIGxlZnQgc3RhdHVzIHRleHRcclxuICAgICAgICAgICAgcmVzcG9uc2l2ZTogdHJ1ZSxcclxuICAgICAgICAgICAgLy8gVGV4dCB0cmFuc2xhdGlvbiBvcHRpb25zXHJcbiAgICAgICAgICAgIC8vIE5vdGUgdGhlIHJlcXVpcmVkIGtleXdvcmRzIGJldHdlZW4gdW5kZXJzY29yZXMgKGUuZyBfTUVOVV8pXHJcbiAgICAgICAgICAgIG9MYW5ndWFnZToge1xyXG4gICAgICAgICAgICAgICAgc1NlYXJjaDogJ1NlYXJjaCBhbGwgY29sdW1uczonLFxyXG4gICAgICAgICAgICAgICAgc0xlbmd0aE1lbnU6ICdfTUVOVV8gcmVjb3JkcyBwZXIgcGFnZScsXHJcbiAgICAgICAgICAgICAgICBpbmZvOiAnU2hvd2luZyBwYWdlIF9QQUdFXyBvZiBfUEFHRVNfJyxcclxuICAgICAgICAgICAgICAgIHplcm9SZWNvcmRzOiAnTm90aGluZyBmb3VuZCAtIHNvcnJ5JyxcclxuICAgICAgICAgICAgICAgIGluZm9FbXB0eTogJ05vIHJlY29yZHMgYXZhaWxhYmxlJyxcclxuICAgICAgICAgICAgICAgIGluZm9GaWx0ZXJlZDogJyhmaWx0ZXJlZCBmcm9tIF9NQVhfIHRvdGFsIHJlY29yZHMpJyxcclxuICAgICAgICAgICAgICAgIG9QYWdpbmF0ZToge1xyXG4gICAgICAgICAgICAgICAgICAgIHNOZXh0OiAnPGVtIGNsYXNzPVwiZmEgZmEtY2FyZXQtcmlnaHRcIj48L2VtPicsXHJcbiAgICAgICAgICAgICAgICAgICAgc1ByZXZpb3VzOiAnPGVtIGNsYXNzPVwiZmEgZmEtY2FyZXQtbGVmdFwiPjwvZW0+J1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICAvLyBEYXRhdGFibGUgQnV0dG9ucyBzZXR1cFxyXG4gICAgICAgICAgICBkb206ICdCZnJ0aXAnLFxyXG4gICAgICAgICAgICBidXR0b25zOiBbXHJcbiAgICAgICAgICAgICAgICB7IGV4dGVuZDogJ2NvcHknLCBjbGFzc05hbWU6ICdidG4taW5mbycgfSxcclxuICAgICAgICAgICAgICAgIHsgZXh0ZW5kOiAnY3N2JywgY2xhc3NOYW1lOiAnYnRuLWluZm8nIH0sXHJcbiAgICAgICAgICAgICAgICB7IGV4dGVuZDogJ2V4Y2VsJywgY2xhc3NOYW1lOiAnYnRuLWluZm8nLCB0aXRsZTogJ1hMUy1GaWxlJyB9LFxyXG4gICAgICAgICAgICAgICAgeyBleHRlbmQ6ICdwZGYnLCBjbGFzc05hbWU6ICdidG4taW5mbycsIHRpdGxlOiAkKCd0aXRsZScpLnRleHQoKSB9LFxyXG4gICAgICAgICAgICAgICAgeyBleHRlbmQ6ICdwcmludCcsIGNsYXNzTmFtZTogJ2J0bi1pbmZvJyB9XHJcbiAgICAgICAgICAgIF1cclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgJCgnI2RhdGF0YWJsZTMnKS5EYXRhVGFibGUoe1xyXG4gICAgICAgICAgICAncGFnaW5nJzogdHJ1ZSwgLy8gVGFibGUgcGFnaW5hdGlvblxyXG4gICAgICAgICAgICAnb3JkZXJpbmcnOiB0cnVlLCAvLyBDb2x1bW4gb3JkZXJpbmdcclxuICAgICAgICAgICAgJ2luZm8nOiB0cnVlLCAvLyBCb3R0b20gbGVmdCBzdGF0dXMgdGV4dFxyXG4gICAgICAgICAgICByZXNwb25zaXZlOiB0cnVlLFxyXG4gICAgICAgICAgICAvLyBUZXh0IHRyYW5zbGF0aW9uIG9wdGlvbnNcclxuICAgICAgICAgICAgLy8gTm90ZSB0aGUgcmVxdWlyZWQga2V5d29yZHMgYmV0d2VlbiB1bmRlcnNjb3JlcyAoZS5nIF9NRU5VXylcclxuICAgICAgICAgICAgb0xhbmd1YWdlOiB7XHJcbiAgICAgICAgICAgICAgICBzU2VhcmNoOiAnU2VhcmNoIGFsbCBjb2x1bW5zOicsXHJcbiAgICAgICAgICAgICAgICBzTGVuZ3RoTWVudTogJ19NRU5VXyByZWNvcmRzIHBlciBwYWdlJyxcclxuICAgICAgICAgICAgICAgIGluZm86ICdTaG93aW5nIHBhZ2UgX1BBR0VfIG9mIF9QQUdFU18nLFxyXG4gICAgICAgICAgICAgICAgemVyb1JlY29yZHM6ICdOb3RoaW5nIGZvdW5kIC0gc29ycnknLFxyXG4gICAgICAgICAgICAgICAgaW5mb0VtcHR5OiAnTm8gcmVjb3JkcyBhdmFpbGFibGUnLFxyXG4gICAgICAgICAgICAgICAgaW5mb0ZpbHRlcmVkOiAnKGZpbHRlcmVkIGZyb20gX01BWF8gdG90YWwgcmVjb3JkcyknLFxyXG4gICAgICAgICAgICAgICAgb1BhZ2luYXRlOiB7XHJcbiAgICAgICAgICAgICAgICAgICAgc05leHQ6ICc8ZW0gY2xhc3M9XCJmYSBmYS1jYXJldC1yaWdodFwiPjwvZW0+JyxcclxuICAgICAgICAgICAgICAgICAgICBzUHJldmlvdXM6ICc8ZW0gY2xhc3M9XCJmYSBmYS1jYXJldC1sZWZ0XCI+PC9lbT4nXHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIC8vIERhdGF0YWJsZSBrZXkgc2V0dXBcclxuICAgICAgICAgICAga2V5czogdHJ1ZVxyXG4gICAgICAgIH0pO1xyXG5cclxuICAgIH1cclxuXHJcbn0pKCk7IiwiLy8gQ3VzdG9tIENvZGVcclxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cclxuXHJcbihmdW5jdGlvbigpIHtcclxuICAgICd1c2Ugc3RyaWN0JztcclxuXHJcbiAgICAkKGluaXRDdXN0b20pO1xyXG5cclxuICAgIGZ1bmN0aW9uIGluaXRDdXN0b20oKSB7XHJcblxyXG4gICAgICAgIC8vIGN1c3RvbSBjb2RlXHJcblxyXG4gICAgfVxyXG5cclxufSkoKTsiXX0=
