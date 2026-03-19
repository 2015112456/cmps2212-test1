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

/* ---------------- RENDERER ---------------- */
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

function setActive(idx) {
    state.activeIndex = idx;
    document.querySelectorAll('.result-item').forEach((el, i) => {
        el.classList.toggle('active', i === idx);
    });
}

function selectMovie(idx) {
    const movies = state.cache.get(state.query);
    const movie = movies[idx];
    if (!movie) return;
    setActive(idx);
    state.selectedMovie = movie;
    renderDetail(state.selectedMovie);
}

function renderDetail(movie) {
    // refactor to use Promise.allSettled to fetch details, credits and trailer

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

    // Cast
    const castGrid = document.getElementById('detail-cast');
    castGrid.innerHTML = '';
    const castFrag = new DocumentFragment();
    console.log(movie.id);
    fetch(`${BASE}/movie/${movie.id}/credits?api_key=${API_KEY}`)
        .then(response => response.json())
        .then(data => {
            data.cast.forEach(c => {
                console.log(c.name, c.character);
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
        });
    //need to fix not appending to html
    castGrid.appendChild(castFrag);

    // Trailer
    // const trailerEl = document.getElementById('detail-trailer');
    // trailerEl.innerHTML = '';
    // if (movie.trailerFailed) {
    //     const msg = document.createElement('p');
    //     msg.className = 'trailer-failed';
    //     msg.textContent = 'Trailer unavailable — videos endpoint returned no results.';
    //     trailerEl.appendChild(msg);
    // } else {
    //     const btn = document.createElement('button');
    //     btn.className = 'trailer-btn';
    //     btn.textContent = '▶  Watch Trailer';
    //     trailerEl.appendChild(btn);
    // }
}

/* ---------------- CORE SEARCH CLASS ---------------- */

const setLoading = (v) => {
    searchWrap.dataset.loading = v;
};

const fetchJSON = (url) => {
    try {
        fetch(url, { signal: state.controller.signal })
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
            renderResults(state.results);
        })
        .catch(error => {
            console.error("Error fetching search results:", error);
        })
        .finally(() => {
            setLoading(false);
        });
    } catch (error) {
        if (error.name === 'AbortError') {
            console.log('Fetch aborted');
        } else {
            console.error("Error initiating fetch:", error);
            setLoading(false);
        }
    }   
};

function executeSearch(query) {
    state.query = query;
    setLoading(true);
    statusBar.textContent = 'FETCHING…';

    if (state.controller) state.controller.abort();
    state.controller = new AbortController();

    // Check cache first
    const cacheHit = state.cache.has(state.query);

    setTimeout(() => {
        // Fetch results from API if not in cache
        fetchJSON(`${BASE}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`);
        
        statusBar.textContent = `${state.results.length} RESULTS · ${cacheHit ? 'CACHE HIT' : 'NETWORK'}`;
    }, cacheHit ? 0 : 600);
}

searchInput.addEventListener('input', () => {
    clearTimeout(state.debounceTimer);
    const q = searchInput.value.trim();
    if (!q) {
        resultList.innerHTML = '';
        statusBar.textContent = 'READY';
        return;
    }
    state.debounceTimer = setTimeout(() => executeSearch(q), 300);
});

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
setTimeout(() => selectMovie(0), 700);
