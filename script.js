// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_RESULTS = [
  { id: 1, title: "Inception", year: 2010, rating: 8.8, genre: "Sci-Fi / Thriller",
    overview: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.",
    backdrop: "https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg",
    poster: "https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
    tagline: "Your mind is the scene of the crime.",
    genres: ["Action", "Sci-Fi", "Thriller"],
    cast: [
      { name: "Leonardo DiCaprio", char: "Cobb", avatar: null },
      { name: "Joseph Gordon-Levitt", char: "Arthur", avatar: null },
      { name: "Elliot Page", char: "Ariadne", avatar: null },
      { name: "Tom Hardy", char: "Eames", avatar: null },
    ],
    trailerFailed: false
  },
  { id: 2, title: "Incendies", year: 2010, rating: 8.2, genre: "Drama / Mystery",
    overview: "Twins journey to the Middle East to discover their family history, discovering a horrifying secret about their mother's past.",
    backdrop: null, poster: null, tagline: "Some secrets are better left buried.",
    genres: ["Drama", "Mystery", "War"],
    cast: [
      { name: "Lubna Azabal", char: "Nawal", avatar: null },
      { name: "Mélissa Désormeaux-Poulin", char: "Jeanne", avatar: null },
    ],
    trailerFailed: false
  },
  { id: 3, title: "In Bruges", year: 2008, rating: 7.9, genre: "Crime / Comedy",
    overview: "Guilt-stricken after a job gone wrong, hitman Ray and his partner await orders from their ruthless boss in Bruges, Belgium.",
    backdrop: null, poster: null, tagline: "Shoot first. Sightsee later.",
    genres: ["Comedy", "Crime", "Drama"],
    cast: [
      { name: "Colin Farrell", char: "Ray", avatar: null },
      { name: "Brendan Gleeson", char: "Ken", avatar: null },
    ],
    trailerFailed: true
  },
  { id: 4, title: "Interstellar", year: 2014, rating: 8.6, genre: "Sci-Fi / Adventure",
    overview: "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival.",
    backdrop: "https://image.tmdb.org/t/p/w1280/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg",
    poster: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    tagline: "Mankind was born on Earth. It was never meant to die here.",
    genres: ["Adventure", "Drama", "Sci-Fi"],
    cast: [
      { name: "Matthew McConaughey", char: "Cooper", avatar: null },
      { name: "Anne Hathaway", char: "Brand", avatar: null },
      { name: "Jessica Chastain", char: "Murph", avatar: null },
    ],
    trailerFailed: false
  },
  { id: 5, title: "Into the Wild", year: 2007, rating: 8.1, genre: "Adventure / Drama",
    overview: "After graduating from college, Christopher McCandless abandoned his possessions, gave savings to charity, and hitchhiked to Alaska.",
    backdrop: null, poster: null, tagline: "Into the wild.",
    genres: ["Adventure", "Biography", "Drama"],
    cast: [{ name: "Emile Hirsch", char: "McCandless", avatar: null }],
    trailerFailed: false
  },
  { id: 6, title: "Inside Out", year: 2015, rating: 8.1, genre: "Animation / Family",
    overview: "After young Riley is uprooted from her Midwest life and moved to San Francisco, her emotions conflict on how best to navigate a new city.",
    backdrop: null, poster: null, tagline: "Meet the little voices inside your head.",
    genres: ["Animation", "Comedy", "Family"],
    cast: [
      { name: "Amy Poehler", char: "Joy", avatar: null },
      { name: "Mindy Kaling", char: "Disgust", avatar: null },
    ],
    trailerFailed: false
  },
  { id: 7, title: "Inglourious Basterds", year: 2009, rating: 8.3, genre: "Drama / War",
    overview: "In Nazi-occupied France during World War II, a plan to assassinate Nazi leaders by a group of Jewish U.S. soldiers coincides with a cinema owner's similar plan.",
    backdrop: null, poster: null, tagline: "Once upon a time in Nazi-occupied France...",
    genres: ["Adventure", "Drama", "War"],
    cast: [
      { name: "Brad Pitt", char: "Lt. Raine", avatar: null },
      { name: "Christoph Waltz", char: "Col. Landa", avatar: null },
    ],
    trailerFailed: false
  },
  { id: 8, title: "In the Mood for Love", year: 2000, rating: 8.1, genre: "Drama / Romance",
    overview: "A journalist and a secretary in 1962 Hong Kong suspect their spouses of having an affair, and grow close in the process.",
    backdrop: null, poster: null, tagline: "Feelings can creep up just like that.",
    genres: ["Drama", "Romance"],
    cast: [
      { name: "Tony Leung", char: "Mr. Chow", avatar: null },
      { name: "Maggie Cheung", char: "Mrs. Chan", avatar: null },
    ],
    trailerFailed: false
  },
];

// ─── State ────────────────────────────────────────────────────────────────────
let activeIndex = -1;
let selectedMovie = null;
const cache = new Map();

// ─── DOM Refs ─────────────────────────────────────────────────────────────────
const searchInput   = document.getElementById('search-input');
const resultList    = document.getElementById('result-list');
const resultHeader  = document.getElementById('results-header');
const statusBar     = document.getElementById('status-bar');
const detailEmpty   = document.getElementById('detail-empty');
const detailContent = document.getElementById('detail-content');
const template      = document.getElementById('result-template');
const searchWrap    = searchInput.closest('[data-loading]');

// ─── Rendering ────────────────────────────────────────────────────────────────
function buildHighlightedTitle(title, query) {
  const container = document.createElement('span');
  if (!query) { container.textContent = title; return container; }
  const idx = title.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) { container.textContent = title; return container; }
  container.appendChild(document.createTextNode(title.slice(0, idx)));
  const mark = document.createElement('span');
  mark.className = 'highlight';
  mark.textContent = title.slice(idx, idx + query.length);
  container.appendChild(mark);
  container.appendChild(document.createTextNode(title.slice(idx + query.length)));
  return container;
}

function renderResults(movies, query) {
  const frag = new DocumentFragment();
  movies.forEach((movie, i) => {
    const clone = template.content.cloneNode(true);
    const item  = clone.querySelector('.result-item');
    const titleEl = clone.querySelector('.result-title');
    const meta    = clone.querySelector('.result-meta');
    const rating  = clone.querySelector('.result-rating');
    const imgSlot = clone.querySelector('.result-poster-placeholder');

    titleEl.appendChild(buildHighlightedTitle(movie.title, query));
    meta.textContent = `${movie.year} · ${movie.genre}`;
    rating.textContent = `★ ${movie.rating}`;

    item.dataset.idx = i;
    item.addEventListener('click', () => selectMovie(i));
    item.addEventListener('keydown', e => { if (e.key === 'Enter') selectMovie(i); });
    frag.appendChild(clone);
  });
  resultList.innerHTML = '';
  resultList.appendChild(frag);
  resultHeader.textContent = `${movies.length} RESULT${movies.length !== 1 ? 'S' : ''}`;
}

function setActive(idx) {
  activeIndex = idx;
  document.querySelectorAll('.result-item').forEach((el, i) => {
    el.classList.toggle('active', i === idx);
  });
}

function selectMovie(idx) {
  const movies = cache.get(searchInput.value.trim()) || MOCK_RESULTS;
  const movie = movies[idx];
  if (!movie) return;
  setActive(idx);
  selectedMovie = movie;
  renderDetail(movie);
}

function renderDetail(movie) {
  detailEmpty.style.display = 'none';
  detailContent.classList.remove('visible');
  void detailContent.offsetWidth; // reflow for re-animation
  detailContent.classList.add('visible');

  // Backdrop
  const bdWrap = document.getElementById('detail-backdrop-wrap');
  bdWrap.innerHTML = '';
  if (movie.backdrop) {
    const img = document.createElement('img');
    img.className = 'detail-backdrop';
    img.src = movie.backdrop;
    img.alt = '';
    bdWrap.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'detail-backdrop-placeholder';
    ph.textContent = '🎬';
    bdWrap.appendChild(ph);
  }

  // Poster
  const posterWrap = document.getElementById('detail-poster-wrap');
  posterWrap.innerHTML = '';
  if (movie.poster) {
    const img = document.createElement('img');
    img.className = 'detail-poster';
    img.src = movie.poster;
    img.alt = movie.title;
    posterWrap.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'detail-poster-placeholder';
    ph.textContent = '🎬';
    posterWrap.appendChild(ph);
  }

  document.getElementById('detail-title').textContent = movie.title;
  document.getElementById('detail-tagline').textContent = movie.tagline;
  document.getElementById('detail-overview').textContent = movie.overview;

  const badges = document.getElementById('detail-badges');
  badges.innerHTML = '';
  const yearBadge = document.createElement('span');
  yearBadge.className = 'badge accent';
  yearBadge.textContent = movie.year;
  badges.appendChild(yearBadge);
  movie.genres.forEach(g => {
    const b = document.createElement('span');
    b.className = 'badge';
    b.textContent = g;
    badges.appendChild(b);
  });

  // Cast
  const castGrid = document.getElementById('detail-cast');
  castGrid.innerHTML = '';
  const castFrag = new DocumentFragment();
  movie.cast.forEach(c => {
    const item = document.createElement('div');
    item.className = 'cast-item';
    const avatar = document.createElement('div');
    avatar.className = 'cast-avatar';
    avatar.textContent = c.name[0];
    const name = document.createElement('div');
    name.className = 'cast-name';
    name.textContent = c.name;
    const char = document.createElement('div');
    char.className = 'cast-char';
    char.textContent = c.char;
    item.appendChild(avatar);
    item.appendChild(name);
    item.appendChild(char);
    castFrag.appendChild(item);
  });
  castGrid.appendChild(castFrag);

  // Trailer
  const trailerEl = document.getElementById('detail-trailer');
  trailerEl.innerHTML = '';
  if (movie.trailerFailed) {
    const msg = document.createElement('p');
    msg.className = 'trailer-failed';
    msg.textContent = 'Trailer unavailable — videos endpoint returned no results.';
    trailerEl.appendChild(msg);
  } else {
    const btn = document.createElement('button');
    btn.className = 'trailer-btn';
    btn.textContent = '▶  Watch Trailer';
    trailerEl.appendChild(btn);
  }
}

// ─── Search Logic (simulated) ─────────────────────────────────────────────────
let debounceTimer = null;
let controller    = null;

function simulateSearch(query) {
  searchWrap.dataset.loading = 'true';
  statusBar.textContent = 'FETCHING…';

  if (controller) controller.abort();
  controller = new AbortController();

  const cacheHit = cache.has(query);

  setTimeout(() => {
    const results = MOCK_RESULTS.filter(m =>
      m.title.toLowerCase().includes(query.toLowerCase())
    );
    cache.set(query, results);
    renderResults(results, query);
    searchWrap.dataset.loading = 'false';
    statusBar.textContent = `${results.length} RESULTS · ${cacheHit ? 'CACHE HIT' : 'NETWORK'}`;
  }, cacheHit ? 0 : 600);
}

searchInput.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  const q = searchInput.value.trim();
  if (!q) {
    resultList.innerHTML = '';
    statusBar.textContent = 'READY';
    return;
  }
  debounceTimer = setTimeout(() => simulateSearch(q), 300);
});

// Keyboard nav
searchInput.addEventListener('keydown', e => {
  const items = document.querySelectorAll('.result-item');
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    const next = Math.min(activeIndex + 1, items.length - 1);
    setActive(next);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    const prev = Math.max(activeIndex - 1, 0);
    setActive(prev);
  } else if (e.key === 'Enter') {
    if (activeIndex >= 0) selectMovie(activeIndex);
  }
});

// ─── Init ─────────────────────────────────────────────────────────────────────
simulateSearch('inc');
setTimeout(() => selectMovie(0), 700);