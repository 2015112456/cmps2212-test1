const state = {
    query: "",
    results: [],
    activeIndex: -1,
    selectedMovie: null,
    cache: new Map(),
    debounceTimer: null,
    controller: null,
    genresMap: new Map(), // id -> name
    genresLoaded: false
};

/* ---------------- CONFIG ---------------- */

const API_KEY = "26b1c907ee56ed7be83972a63686feb0";
const BASE = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p/w500";
const BACKDROP = "https://image.tmdb.org/t/p/original";

/* ---------------- DOM REFS ---------------- */

const searchInput   = document.getElementById('search-input');
const resultList    = document.getElementById('result-list');
const resultHeader  = document.getElementById('results-header');
const statusBar     = document.getElementById('status-bar');
const detailEmpty   = document.getElementById('detail-empty');
const detailContent = document.getElementById('detail-content');
const template      = document.getElementById('result-template');
const searchWrap    = searchInput.closest('[data-loading]');

/* ---------------- RENDER FUNCTIONS ---------------- */

// Function to build a title element with the search query highlighted
function buildHighlightedTitle(title) {
    const container = document.createElement('span');
    if (!state.query) { container.textContent = title; return container; }
    const idx = title.toLowerCase().indexOf(state.query.toLowerCase());
    if (idx === -1) { container.textContent = title; return container; }
    container.appendChild(document.createTextNode(title.slice(0, idx)));
    const mark = document.createElement('span');
    mark.className = 'highlight';
    mark.textContent = title.slice(idx, idx + state.query.length);
    container.appendChild(mark);
    container.appendChild(document.createTextNode(title.slice(idx + state.query.length)));
    return container;
}

// Function to render search results in the sidebar
function renderResults(movies) {
    const frag = new DocumentFragment();
    movies.forEach((movie, i) => {
        const clone = template.content.cloneNode(true);
        const item  = clone.querySelector('.result-item');
        const titleEl = clone.querySelector('.result-title');
        const meta    = clone.querySelector('.result-meta');
        const rating  = clone.querySelector('.result-rating');
        const imgSlot = clone.querySelector('.result-poster-placeholder');
        
        const genreNames = state.genresLoaded ? movie.genre_ids.map(id => state.genresMap.get(id)).filter(Boolean) : [];
        titleEl.appendChild(buildHighlightedTitle(movie.title));
        const genreText = genreNames.length ? genreNames.join(', ') : 'Loading genres...';
        meta.textContent = `${movie.release_date.split('-')[0]} · ${genreText}`;
        rating.textContent = `★ ${movie.vote_average.toFixed(1)}`;
        const imgElement = document.createElement('img');
        imgElement.src = `${IMG}${movie.poster_path}`;
        if(imgElement.src !== `${IMG}null`) {
            imgSlot.innerHTML = '';
            imgSlot.appendChild(imgElement);
        }
        
        item.dataset.idx = i;
        item.addEventListener('click', () => selectMovie(i));
        item.addEventListener('keydown', e => { if (e.key === 'Enter') selectMovie(i); });
        frag.appendChild(clone);
    });
    resultList.innerHTML = '';
    resultList.appendChild(frag);
    resultHeader.textContent = `${movies.length} RESULT${movies.length !== 1 ? 'S' : ''}`;
}

// Function to set active state on selected search result
function setActive(idx) {
    state.activeIndex = idx;
    document.querySelectorAll('.result-item').forEach((el, i) => {
        el.classList.toggle('active', i === idx);
    });
}

// Function to handle movie selection
function selectMovie(idx) {
    const movies = state.cache.get(state.query);
    const movie = movies[idx];
    if (!movie) return;
    setActive(idx);
    state.selectedMovie = movie;
    renderDetail(state.selectedMovie);
}

// Function to render movie details once a movie is selected
function renderDetail(movie) {
    detailEmpty.style.display = 'none';
    detailContent.classList.remove('visible');
    void detailContent.offsetWidth; // reflow for re-animation
    detailContent.classList.add('visible');

    // Backdrop
    const bdWrap = document.getElementById('detail-backdrop-wrap');
    bdWrap.innerHTML = '';
    if (movie.backdrop_path) {
        const img = document.createElement('img');
        img.className = 'detail-backdrop';
        img.src = `${IMG}${movie.backdrop_path}`;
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
    if (movie.poster_path) {
        const img = document.createElement('img');
        img.className = 'detail-poster';
        img.src = `${IMG}${movie.poster_path}`;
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
    yearBadge.textContent = movie.release_date.split('-')[0];
    badges.appendChild(yearBadge);
    const genres = state.genresLoaded ? movie.genre_ids.map(id => state.genresMap.get(id)).filter(Boolean) : [];
    genres.forEach(g => {
        const b = document.createElement('span');
        b.className = 'badge';
        b.textContent = g;
        badges.appendChild(b);
    });
    
    Promise.allSettled([
        fetch(`${BASE}/movie/${movie.id}/credits?api_key=${API_KEY}`),
        fetch(`${BASE}/movie/${movie.id}/videos?api_key=${API_KEY}`)
    ]).then(responses => {
        if (responses[0].status === 'fulfilled' && responses[1].status === 'fulfilled') 
            return Promise.all([responses[0].value.json(), responses[1].value.json()]);
        else {
            if (responses[0].status === 'rejected') console.error("Credits fetch failed:", responses[0].reason);
            if (responses[1].status === 'rejected') console.error("Videos fetch failed:", responses[1].reason);
            return [null, null]; 
        }
    })
    .then(data => {
        // Cast
        if (data[0]) {
            const castData = data[0].cast;
            const castGrid = document.getElementById('detail-cast');
            castGrid.innerHTML = '';
            const castFrag = new DocumentFragment();
            castData.forEach(c => {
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
                char.textContent = c.character;
                item.appendChild(avatar);
                item.appendChild(name);
                item.appendChild(char);
                castFrag.appendChild(item);
            });
            castGrid.appendChild(castFrag);
        } else {
            console.error("Error fetching cast:", data[0].reason);
            const castGrid = document.getElementById('detail-cast');
            castGrid.innerHTML = '';
            const msg = document.createElement('p');
            msg.className = 'cast-failed';
            msg.textContent = 'Cast information unavailable — credits endpoint failed to fetch.';
            castGrid.appendChild(msg);
        }

        // NOTE: Start Live Server extension to test trailers locally, as CORS policy blocks YouTube API requests
        // Otherwise, click "▶  Watch Trailer" Button to open trailer in a new tab
        // Trailer
        if (data[1]) {
            const trailerData = data[1].results;
            const trailerEl = document.getElementById('detail-trailer');
            trailerEl.innerHTML = '';
            const trailer = trailerData.find(v => v.type === 'Trailer' && v.site === 'YouTube');
            if (trailer) {
                const embedUrl = `https://www.youtube-nocookie.com/embed/${trailer.key}?autoplay=0&controls=1`; 
            
                const iframe = document.createElement('iframe');
                iframe.src = embedUrl;
                iframe.width = "560";
                iframe.height = "315";
                iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
                iframe.allowFullscreen = true;
                iframe.referrerPolicy = "strict-origin-when-cross-origin"

                const btn = document.createElement('button');
                const trailerUrl = `https://www.youtube.com/watch?v=${trailer.key}`;
                btn.className = 'trailer-btn';
                btn.textContent = '▶  Watch Trailer';
                btn.addEventListener('click', () => {
                    window.open(trailerUrl);
                });

                trailerEl.appendChild(iframe);
                trailerEl.appendChild(btn);
            } else {
                const msg = document.createElement('p');
                msg.className = 'trailer-failed';
                msg.textContent = 'Trailer unavailable — videos endpoint returned no results.';
                trailerEl.appendChild(msg);
            }
        } else {
            console.error("Error fetching trailer:", data[1].reason);
            const trailerEl = document.getElementById('detail-trailer');
            trailerEl.innerHTML = '';
            const msg = document.createElement('p');
            msg.className = 'trailer-failed';
            msg.textContent = 'Trailer unavailable — videos endpoint failed to fetch.';
            trailerEl.appendChild(msg);
        }
    })
    .catch(error => {
        console.error("Error during details fetch:", error);
    });
}

/* ---------------- SEARCH FUNCTIONS ---------------- */

// Helper function to set loading state
const setLoading = (v) => {
    searchWrap.dataset.loading = v;
};

// Fetch search results based on query
const fetchSearchResults = (url) => {
    return fetch(url, { signal: state.controller.signal })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            } 
            return response.json();
        })
        .then(data => {
            state.results = data.results.filter(m =>
                m.title.toLowerCase().includes(state.query.toLowerCase())
            );
            state.cache.set(state.query, state.results);
        })
        .catch(error => {
            if (error.name === 'AbortError') {
                console.log('Fetch aborted');
                return;
            }
            console.error("Error initiating fetch:", error);
            throw error; // Re-throw to propagate to allSettled
        });
};

// Fetch list of genres and build id->name map for easy lookup later
function fetchGenresList() {
    fetch(`${BASE}/genre/movie/list?api_key=${API_KEY}`)
    .then(response => response.json())
    .then(data => {
        data.genres.forEach(g => {
            state.genresMap.set(g.id, g.name);
        });
        state.genresLoaded = true;
    })
    .catch(error => {
        console.error("Error fetching genres:", error);
    });
}

// Main search execution function
function executeSearch(query) {
    state.query = query;
    setLoading(true);
    statusBar.textContent = 'FETCHING…';

    if (state.controller) state.controller.abort();
    state.controller = new AbortController();

    // Check cache first
    const cacheHit = state.cache.has(state.query);
    if (cacheHit) {
        state.results = state.cache.get(state.query);
        renderResults(state.results);
        statusBar.textContent = `${state.results.length} RESULTS · CACHE HIT`;
        setLoading(false);
        return;
    }

    // Fetch search results and list of genres concurrently
    Promise.allSettled([
        fetchSearchResults(`${BASE}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`),
        fetchGenresList()
    ])
    .then(results => {
        if (results[0].status === 'fulfilled') {
            renderResults(state.results);
            statusBar.textContent = `${state.results.length} RESULTS · NETWORK`;
        } else {
            console.error("Error fetching search results:", results[0].reason);
            statusBar.textContent = 'ERROR FETCHING RESULTS';
        }
    })
    .catch(error => {
        console.error("Error during search and genre fetch:", error);
    })
    .finally(() => {
        setLoading(false);
    });
}

/* ---------------- EVENT HANDLERS ---------------- */

// Search input event with debounce
searchInput.addEventListener('input', () => {
    clearTimeout(state.debounceTimer);
    const q = searchInput.value.trim();
    if (!q) {
        resultList.innerHTML = '';
        statusBar.textContent = 'READY';
        return;
    }
    state.debounceTimer = setTimeout(() => executeSearch(q), 300); //if typing too fast, reduce delay to 100ms to properly see cancelled requests.
});

// Keyboard nav
searchInput.addEventListener('keydown', e => {
    const items = document.querySelectorAll('.result-item');
    if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = Math.min(state.activeIndex + 1, items.length - 1);
        setActive(next);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = Math.max(state.activeIndex - 1, 0);
        setActive(prev);
    } else if (e.key === 'Enter') {
        if (state.activeIndex >= 0) selectMovie(state.activeIndex);
    }
});

