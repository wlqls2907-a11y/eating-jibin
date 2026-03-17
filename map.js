(function () {
  "use strict";

  var mapInstance = null;
  var userMarker = null;
  var placeMarkers = [];
  var defaultCenter = { lat: 37.5665, lng: 126.9780 };
  var SEARCH_RADIUS = 2000;
  var MAX_RESULTS = 12;

  function getApiKey() {
    return (typeof window.GOOGLE_MAPS_API_KEY === "string" && window.GOOGLE_MAPS_API_KEY.length > 0)
      ? window.GOOGLE_MAPS_API_KEY
      : null;
  }

  function showMapMessage(text, isError) {
    var el = document.getElementById("map-message");
    var container = document.getElementById("map-container");
    if (!el) return;
    el.textContent = text;
    el.className = "map-message" + (isError ? " error" : "");
    el.classList.remove("hidden");
    if (container) container.classList.add("hidden");
  }

  function hideMapMessage() {
    var el = document.getElementById("map-message");
    var container = document.getElementById("map-container");
    if (el) el.classList.add("hidden");
    if (container) container.classList.remove("hidden");
  }

  function getRecommendedFoods() {
    var rec = window.currentRecommendations;
    if (!rec) return [];
    var list = [];
    if (rec.아침) list.push(rec.아침);
    if (rec.점심) list.push(rec.점심);
    if (rec.저녁) list.push(rec.저녁);
    var seen = {};
    return list.filter(function (f) {
      if (seen[f]) return false;
      seen[f] = true;
      return true;
    });
  }

  function clearPlaceMarkers() {
    placeMarkers.forEach(function (m) {
      if (m && m.setMap) m.setMap(null);
    });
    placeMarkers = [];
  }

  function initMapWithApi(userLatLng) {
    var container = document.getElementById("map-container");
    if (!container) return;

    hideMapMessage();
    var center = userLatLng || defaultCenter;

    mapInstance = new google.maps.Map(container, {
      center: center,
      zoom: 15,
      mapTypeControl: true,
      fullscreenControl: true
    });

    if (userMarker && userMarker.setMap) userMarker.setMap(null);
    if (userLatLng) {
      userMarker = new google.maps.Marker({
        position: userLatLng,
        map: mapInstance,
        title: "내 위치",
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: "#4285f4",
          fillOpacity: 1,
          strokeColor: "#fff",
          strokeWeight: 2
        }
      });
    }

    clearPlaceMarkers();
    var foods = getRecommendedFoods();
    var keyword = foods.length > 0 ? foods[0] : "";

    var service = new google.maps.places.PlacesService(mapInstance);

    function addPlaceMarker(place, type) {
      if (!place.geometry || !place.geometry.location) return;
      var marker = new google.maps.Marker({
        position: place.geometry.location,
        map: mapInstance,
        title: place.name
      });
      placeMarkers.push(marker);
    }

    var pending = 0;
    function checkDone() {
      pending--;
      if (pending <= 0 && userLatLng) {
        var bounds = new google.maps.LatLngBounds();
        bounds.extend(userLatLng);
        placeMarkers.forEach(function (m) {
          if (m.getPosition()) bounds.extend(m.getPosition());
        });
        if (placeMarkers.length > 0) mapInstance.fitBounds(bounds, 80);
      }
    }

    pending = 3;

    var reqRestaurant = {
      location: center,
      radius: SEARCH_RADIUS,
      type: "restaurant"
    };
    if (keyword) reqRestaurant.keyword = keyword;

    service.nearbySearch(reqRestaurant, function (results, status) {
      if (status === google.maps.places.PlacesServiceStatus.OK && results) {
        results.slice(0, MAX_RESULTS).forEach(function (p) { addPlaceMarker(p, "restaurant"); });
      }
      checkDone();
    });

    service.nearbySearch({
      location: center,
      radius: SEARCH_RADIUS,
      type: "convenience_store"
    }, function (results, status) {
      if (status === google.maps.places.PlacesServiceStatus.OK && results) {
        results.slice(0, MAX_RESULTS).forEach(function (p) { addPlaceMarker(p, "convenience"); });
      }
      checkDone();
    });

    service.nearbySearch({
      location: center,
      radius: SEARCH_RADIUS,
      type: "supermarket"
    }, function (results, status) {
      if (status === google.maps.places.PlacesServiceStatus.OK && results) {
        results.slice(0, MAX_RESULTS).forEach(function (p) { addPlaceMarker(p, "mart"); });
      }
      checkDone();
    });
  }

  function loadGoogleMapsThenInit(userLatLng) {
    if (typeof google !== "undefined" && google.maps) {
      initMapWithApi(userLatLng);
      return;
    }
    var key = getApiKey();
    var script = document.createElement("script");
    script.async = true;
    script.defer = true;
    script.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(key) + "&libraries=places&callback=onGoogleMapsReady";
    window.onGoogleMapsReady = function () {
      initMapWithApi(userLatLng);
    };
    document.head.appendChild(script);
  }

  function tryGeolocationThenInit() {
    if (!navigator.geolocation) {
      showMapMessage("이 브라우저에서는 위치를 사용할 수 없습니다. 지도는 기본 위치(서울)로 표시됩니다.", false);
      loadGoogleMapsThenInit(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      function (position) {
        var userLatLng = { lat: position.coords.latitude, lng: position.coords.longitude };
        loadGoogleMapsThenInit(userLatLng);
      },
      function () {
        showMapMessage("위치를 사용할 수 없습니다. 지도는 기본 위치(서울)로 표시됩니다.", false);
        loadGoogleMapsThenInit(null);
      },
      { timeout: 10000, maximumAge: 60000 }
    );
  }

  function initMapView() {
    var key = getApiKey();
    if (!key) {
      showMapMessage("Google Maps API 키를 config.js에 설정해 주세요.", true);
      return;
    }
    tryGeolocationThenInit();
  }

  window.initMapView = initMapView;
})();
