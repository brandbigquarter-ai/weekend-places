const regions = document.querySelector("#regions");
const places = document.querySelector("#places");
const heading = document.querySelector("#results-title");
const status = document.querySelector("#status");
const results = document.querySelector(".results");
const explore = document.querySelector(".explore");
const mapElement = document.querySelector("#map");
const mapStatus = document.querySelector("#map-status");
let map;
let activeMarkers = [];

function hasCoordinates({ lat, lng }) {
  return Number.isFinite(lat) && Math.abs(lat) <= 90
    && Number.isFinite(lng) && Math.abs(lng) <= 180;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function createCard(place, marker) {
  const card = element("li", "", "card");
  const source = element("a", "출처 보기 ↗");
  const sourceUrl = new URL(place.source);
  if (["https:", "http:"].includes(sourceUrl.protocol)) {
    source.href = sourceUrl.href;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.setAttribute("aria-label", place.name + " 출처 보기 (새 탭)");
  }
  const actions = element("div", "", "card-actions");
  if (marker) {
    const locate = element("button", "지도에서 보기", "locate");
    locate.type = "button";
    locate.setAttribute("aria-label", place.name + " 지도에서 보기");
    locate.addEventListener("click", () => {
      if (!marker.getPopup().isOpen()) marker.togglePopup();
      mapElement.scrollIntoView({ block: "nearest" });
    });
    actions.append(locate);
  }
  actions.append(source);
  card.append(
    element("span", place.kind, "kind"),
    element("h3", place.name),
    element("p", place.desc),
    actions,
  );
  return card;
}

function showMap(matches) {
  const markers = new Map();
  const located = matches.filter(hasCoordinates);
  for (const marker of activeMarkers) marker.remove();
  activeMarkers = [];
  mapStatus.textContent = "";
  mapElement.hidden = true;
  if (!located.length) {
    mapStatus.textContent = "지도에 표시할 여행지가 없어요.";
    return markers;
  }
  const gl = window.maplibregl;
  mapElement.hidden = false;
  try {
    if (!map) {
      map = new gl.Map({
        container: mapElement,
        style: "https://tiles.openfreemap.org/styles/positron",
        scrollZoom: false,
      });
      map.addControl(new gl.NavigationControl({ showCompass: false }), "top-left");
      map.on("error", () => {
        if (!mapElement.hidden) mapStatus.textContent = "지도 배경 일부를 불러오지 못했어요.";
      });
      map.on("idle", () => {
        if (!mapElement.hidden && map.areTilesLoaded()) mapStatus.textContent = "";
      });
    }
  } catch {
    mapElement.hidden = true;
    mapStatus.textContent = "지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.";
    return markers;
  }
  map.resize();
  const bounds = new gl.LngLatBounds();
  for (const place of located) {
    const point = [place.lng, place.lat];
    const pin = element("button", "", "map-pin");
    pin.type = "button";
    pin.title = place.name;
    pin.setAttribute("aria-label", place.name);
    const popup = new gl.Popup({ offset: 22 }).setText(place.name);
    const marker = new gl.Marker({ element: pin, anchor: "bottom" })
      .setLngLat(point).setPopup(popup).addTo(map);
    activeMarkers.push(marker);
    markers.set(place, marker);
    bounds.extend(point);
  }
  map.fitBounds(bounds, { padding: 36, maxZoom: 15, duration: 0 });
  return markers;
}

function showRegion(region, allPlaces) {
  const matches = allPlaces.filter((place) => place.region === region);
  explore.classList.toggle("explore-empty", matches.length === 0);
  const markers = showMap(matches);
  heading.textContent = region + " 추천 여행지";
  places.replaceChildren(...matches.map((place) => createCard(place, markers.get(place))));
  status.textContent = matches.length ? matches.length + "곳" : "아직 등록된 여행지가 없어요.";
}

async function loadData() {
  if (location.protocol === "file:") {
    return JSON.parse(document.querySelector("#embedded-places").textContent);
  }
  const response = await fetch("./data/places.json");
  if (!response.ok) throw new Error("Failed to load places");
  return response.json();
}

async function initialize() {
  try {
    const data = await loadData();
    const [firstRegion] = data.regions;
    for (const region of data.regions) {
      const label = element("label", "", "region");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "region";
      input.value = region;
      input.checked = region === firstRegion;
      label.append(input, element("span", region));
      regions.append(label);
    }
    regions.addEventListener("change", (event) => showRegion(event.target.value, data.places));
    if (firstRegion) showRegion(firstRegion, data.places);
    else status.textContent = "아직 등록된 지역이 없어요.";
  } catch {
    status.textContent = "여행지를 불러오지 못했어요. 페이지를 다시 열어 주세요.";
  } finally {
    results.setAttribute("aria-busy", "false");
  }
}

initialize();
