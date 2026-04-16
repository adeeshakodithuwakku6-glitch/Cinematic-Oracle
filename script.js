// ---------- CONFIG ----------
const API_KEY = '1e312a55';
const BASE_URL = 'https://www.omdbapi.com/';

// DOM elements
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const yearInput = document.getElementById('yearInput');
const typeSelect = document.getElementById('typeSelect');
const movieGrid = document.getElementById('movieGridContainer');
const loadingSpinner = document.getElementById('loadingSpinner');
const errorBox = document.getElementById('errorBox');
const resultsHeader = document.getElementById('resultsHeader');
const resultCountSpan = document.getElementById('resultCount');
const modal = document.getElementById('detailModal');
const modalContentDiv = document.getElementById('modalDynamicContent');
const closeModalBtn = document.getElementById('closeModalBtn');

// Helper: show/hide loading
function setLoading(isLoading) {
    loadingSpinner.style.display = isLoading ? 'flex' : 'none';
    if (isLoading) {
        errorBox.innerHTML = '';
        movieGrid.innerHTML = '';
        resultsHeader.style.display = 'none';
    }
}

function showError(message) {
    errorBox.innerHTML = `<div class="error-message">⚠️ ${message}</div>`;
    movieGrid.innerHTML = '';
    resultsHeader.style.display = 'none';
}

// fetch search results (list)
async function searchMovies(searchTerm, year, type) {
    if (!searchTerm.trim()) {
        showError('Please enter a movie or series title.');
        return null;
    }

    setLoading(true);
    errorBox.innerHTML = '';

    const params = new URLSearchParams({
        apikey: API_KEY,
        s: searchTerm.trim(),
        type: type,
        page: 1
    });
    if (year && /^\d{4}$/.test(year.trim())) {
        params.append('y', year.trim());
    }

    try {
        const response = await fetch(`${BASE_URL}?${params.toString()}`);
        const data = await response.json();

        if (data.Response === 'True') {
            return data;
        } else {
            showError(data.Error || 'No results found. Try another title.');
            return null;
        }
    } catch (err) {
        console.error(err);
        showError('Network error or API unreachable. Check connection.');
        return null;
    } finally {
        setLoading(false);
    }
}

// fetch single movie by imdbID (full plot & details)
async function fetchMovieDetails(imdbID) {
    try {
        const params = new URLSearchParams({
            apikey: API_KEY,
            i: imdbID,
            plot: 'full'
        });
        const response = await fetch(`${BASE_URL}?${params.toString()}`);
        const data = await response.json();
        if (data.Response === 'True') {
            return data;
        } else {
            return null;
        }
    } catch (err) {
        console.error('detail fetch error', err);
        return null;
    }
}

// render movie grid cards
function renderMovieGrid(movies, totalResults) {
    if (!movies || movies.length === 0) {
        movieGrid.innerHTML = '';
        showError('No movies matched your filters.');
        resultsHeader.style.display = 'none';
        return;
    }

    resultCountSpan.innerText = `${movies.length} of ${totalResults || movies.length} titles`;
    resultsHeader.style.display = 'flex';

    movieGrid.innerHTML = movies.map(movie => {
        const posterUrl = movie.Poster !== 'N/A' ? movie.Poster : '';
        const yearDisplay = movie.Year || 'N/A';
        const imdbRatingPlaceholder = movie.imdbRating ? `⭐ ${movie.imdbRating}` : '⭐ N/A';
        const typeBadge = movie.Type ? movie.Type.toUpperCase() : 'MOVIE';
        
        return `
            <div class="movie-card" data-imdb="${movie.imdbID}">
                <div class="poster-wrapper">
                    ${posterUrl ? `<img class="movie-poster" src="${posterUrl}" alt="${movie.Title}" loading="lazy" onerror="this.onerror=null;this.src='';this.parentElement.innerHTML='<div class=\'no-poster\'>🎞️ Poster not available</div>';">` : `<div class="no-poster">🎞️ No poster art</div>`}
                </div>
                <div class="movie-info">
                    <div class="movie-title">
                        <span>${escapeHtml(movie.Title)}</span>
                        <span class="movie-year">${escapeHtml(yearDisplay)}</span>
                    </div>
                    <div class="movie-type">${escapeHtml(typeBadge)}</div>
                    <div class="imdb-badge">⭐ ${imdbRatingPlaceholder}</div>
                    <button class="detail-btn" data-id="${movie.imdbID}">📖 Full details</button>
                </div>
            </div>
        `;
    }).join('');

    // attach event listeners to detail buttons
    document.querySelectorAll('.detail-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const imdbId = btn.getAttribute('data-id');
            if (imdbId) openDetailModal(imdbId);
        });
    });
}

// simple escape to avoid XSS
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    }).replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, function(c) {
        return c;
    });
}

// open modal with full info using imdbID
async function openDetailModal(imdbID) {
    modal.style.display = 'flex';
    modalContentDiv.innerHTML = `<div class="loading" style="background:transparent;">Loading film details ... 🎬</div>`;
    
    const details = await fetchMovieDetails(imdbID);
    if (!details) {
        modalContentDiv.innerHTML = `<div class="error-message">Failed to load details. Try again.</div>`;
        return;
    }
    
    const poster = details.Poster && details.Poster !== 'N/A' ? details.Poster : '';
    const title = escapeHtml(details.Title || 'Untitled');
    const year = escapeHtml(details.Year || 'Unknown');
    const rated = escapeHtml(details.Rated || 'Not rated');
    const runtime = escapeHtml(details.Runtime || 'N/A');
    const genre = escapeHtml(details.Genre || '—');
    const director = escapeHtml(details.Director || '—');
    const actors = escapeHtml(details.Actors || '—');
    const plot = escapeHtml(details.Plot || 'No plot summary available.');
    const imdbRating = details.imdbRating || 'N/A';
    const imdbVotes = details.imdbVotes || 'N/A';
    const awards = escapeHtml(details.Awards || 'N/A');
    const boxOffice = details.BoxOffice && details.BoxOffice !== 'N/A' ? escapeHtml(details.BoxOffice) : 'Not available';
    const metascore = details.Metascore !== 'N/A' ? details.Metascore : '—';
    
    let ratingsHtml = '';
    if (details.Ratings && details.Ratings.length) {
        ratingsHtml = `<div style="margin: 12px 0;"><strong>Ratings:</strong><br/>` + 
            details.Ratings.map(r => `<span class="rating-badge">${escapeHtml(r.Source)}: ${escapeHtml(r.Value)}</span>`).join('') + 
            `</div>`;
    }
    
    modalContentDiv.innerHTML = `
        <h2 style="margin-bottom: 0.5rem;">${title} <span style="font-size: 1rem; background:#2a2f3f; padding: 0.2rem 0.6rem; border-radius: 40px;">${year}</span></h2>
        <div class="modal-detail-flex">
            <div class="modal-poster">
                ${poster ? `<img src="${poster}" alt="${title} poster" onerror="this.src='';this.alt='poster missing';">` : `<div style="background:#111; border-radius:1rem; padding:2rem; text-align:center;">🎞️ Poster unavailable</div>`}
            </div>
            <div class="modal-info">
                <p><strong>⭐ IMDb:</strong> ${imdbRating} / 10 (${imdbVotes} votes) &nbsp;| <strong>🎭 Metascore:</strong> ${metascore}</p>
                <p><strong>🎬 Genre:</strong> ${genre} &nbsp;| <strong>⏱️ Runtime:</strong> ${runtime}</p>
                <p><strong>🔞 Rated:</strong> ${rated} &nbsp;| <strong>📅 Released:</strong> ${escapeHtml(details.Released || year)}</p>
                <p><strong>🎥 Director:</strong> ${director}</p>
                <p><strong>🎭 Actors:</strong> ${actors}</p>
                ${ratingsHtml}
                <p><strong>🏆 Awards:</strong> ${awards}</p>
                <p><strong>💰 Box Office:</strong> ${boxOffice}</p>
                <hr style="border-color:#2a3448; margin: 12px 0;">
                <p><strong>📖 Plot:</strong><br>${plot}</p>
                <p><small><strong>Country:</strong> ${escapeHtml(details.Country || '—')} &nbsp;| <strong>Language:</strong> ${escapeHtml(details.Language || '—')}</small></p>
            </div>
        </div>
    `;
}

// main search handler
async function handleSearch(event) {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (!query) {
        showError('Enter a movie title (e.g., "Guardians", "Inception")');
        return;
    }
    const year = yearInput.value.trim();
    const type = typeSelect.value;
    
    const resultData = await searchMovies(query, year, type);
    if (resultData && resultData.Search) {
        renderMovieGrid(resultData.Search, resultData.totalResults);
    } else {
        if (!resultData) return;
        if (resultData.Search === undefined || resultData.Search.length === 0) {
            movieGrid.innerHTML = '';
            resultsHeader.style.display = 'none';
            showError('No matching titles found. Try different keywords.');
        }
    }
}

// close modal listeners
function closeModal() {
    modal.style.display = 'none';
}

window.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});
closeModalBtn.addEventListener('click', closeModal);
searchForm.addEventListener('submit', handleSearch);

// initial demo search
async function initialDemoSearch() {
    searchInput.value = 'Guardians';
    setTimeout(() => {
        handleSearch(new Event('submit'));
    }, 100);
}

initialDemoSearch();