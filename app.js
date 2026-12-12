const regions = document.querySelector("#regions");
const places = document.querySelector("#places");
const heading = document.querySelector("#results-title");
const status = document.querySelector("#status");
const results = document.querySelector(".results");

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function createCard(place) {
  const card = element("li", "", "card");
  const source = element("a", "출처 보기 ↗");
  const sourceUrl = new URL(place.source);
  if (["https:", "http:"].includes(sourceUrl.protocol)) {
    source.href = sourceUrl.href;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.setAttribute("aria-label", place.name + " 출처 보기 (새 탭)");
  }
  card.append(
    element("span", place.kind, "kind"),
    element("h3", place.name),
    element("p", place.desc),
    source,
  );
  return card;
}

function showRegion(region, allPlaces) {
  const matches = allPlaces.filter((place) => place.region === region);
  heading.textContent = region + " 추천 여행지";
  places.replaceChildren(...matches.map(createCard));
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
