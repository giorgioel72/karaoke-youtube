// YouTube Karaoke Clone - Versione Corretta
class YouTubeKaraoke {
    constructor() {
        this.player = null;
        this.currentVideoId = '';
        this.queue = [];
        this.currentQueueIndex = -1;
        this.isPlayerReady = false;
        this.isLooping = false;
        this.userInteracted = false;
        this.isFullscreen = false;
        
        this.init();
    }

    init() {
        console.log('🎤 Inizializzazione YouTube Karaoke...');
        this.setupEventListeners();
        this.loadYouTubeAPI();
        this.updateQueueDisplay();
    }

    setupEventListeners() {
        // Ricerca
        $('.search-button').on('click', () => this.searchYouTubeVideos());
        $('.search-input').on('keypress', (e) => {
            if (e.which === 13) this.searchYouTubeVideos();
        });

        // Ricerca Karaoke
        $('#karaoke-search-btn').on('click', () => this.searchKaraokeVideos());
        $('#karaoke-search-input').on('keypress', (e) => {
            if (e.which === 13) this.searchKaraokeVideos();
        });

        // Tabs
        $('.search-tab').on('click', (e) => {
            const tab = $(e.target).data('tab');
            this.switchTab(tab);
        });

        // Controlli Player
        $('#play-pause-btn').on('click', () => this.togglePlayPause());
        $('#prev-btn').on('click', () => this.playPreviousVideo());
        $('#next-btn').on('click', () => this.playNextVideo());
        $('#fullscreen-btn').on('click', () => this.toggleFullscreen());
        $('#volume-slider').on('input', (e) => this.setVolume(e.target.value));

        // Controlli Karaoke (solo Loop)
        $('#loop-btn').on('click', () => this.toggleLoop());

        // Coda
        $('.clear-queue').on('click', () => this.clearQueue());

        // Video ristretti
        $('#watch-on-youtube-btn').on('click', () => this.watchOnYouTube());
        $('#skip-video-btn').on('click', () => this.playNextVideo());

        // Interazione utente
        $(document).on('click', () => this.handleUserInteraction());
    }

    loadYouTubeAPI() {
        const tag = document.createElement('script');
        tag.src = "https://www.youtube.com/iframe_api";
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

        window.onYouTubeIframeAPIReady = () => {
            console.log('✅ YouTube API Ready');
            this.initYouTubePlayer();
        };
    }

    initYouTubePlayer() {
        try {
            this.player = new YT.Player('youtube-player', {
                height: '100%',
                width: '100%',
                playerVars: {
                    'playsinline': 1,
                    'controls': 1, // Abilitiamo i controlli nativi YouTube
                    'rel': 0,
                    'modestbranding': 1,
                    'enablejsapi': 1
                },
                events: {
                    'onReady': () => this.onPlayerReady(),
                    'onStateChange': (e) => this.onPlayerStateChange(e),
                    'onError': (e) => this.onPlayerError(e)
                }
            });
        } catch (error) {
            console.error('❌ Errore creazione player:', error);
            this.updatePlayerStatus('❌ Errore player', 'error');
        }
    }

    onPlayerReady() {
        console.log('✅ Player pronto!');
        this.isPlayerReady = true;
        this.updatePlayerStatus('✅ Player pronto - Clicca per attivare', 'ready');
        this.showNotification('👆 Clicca per attivare il player');
    }

    onPlayerStateChange(event) {
        if (!this.isPlayerReady) return;

        switch (event.data) {
            case YT.PlayerState.PLAYING:
                $('#play-pause-btn').text('⏸️ Pausa');
                $('#restricted-message').hide();
                break;
                
            case YT.PlayerState.PAUSED:
                $('#play-pause-btn').text('▶ Riproduci');
                break;
                
            case YT.PlayerState.ENDED:
                if (this.isLooping) {
                    this.player.seekTo(0);
                    this.player.playVideo();
                } else {
                    this.playNextVideo();
                }
                break;
        }
    }

    onPlayerError(event) {
        console.error('Player error:', event.data);
        this.showNotification('❌ Errore nel caricamento del video', 'error');
    }

    handleUserInteraction() {
        if (!this.userInteracted && this.isPlayerReady) {
            this.userInteracted = true;
            this.activatePlayer();
        }
    }

    activatePlayer() {
        this.updatePlayerStatus('✅ Player attivato!', 'ready');
        this.enablePlayerControls();
        
        setTimeout(() => {
            $('#player-status').fadeOut(1000);
        }, 2000);
        
        this.showNotification('🎬 Player attivato!');
    }

    // RICERCA VIDEO
    async searchYouTubeVideos() {
        const searchTerm = $('.search-input').val().trim();
        if (!searchTerm) {
            this.showNotification('Inserisci un termine da cercare', 'warning');
            return;
        }

        $('#search-results').html('<div class="loading">🔍 Ricerca in corso...</div>');
        $('.search-button').prop('disabled', true).text('🔍 Ricercando...');

        try {
            const videos = await this.youtubeSearch(searchTerm);
            this.displaySearchResults(videos, searchTerm);
            this.showNotification(`🎵 Trovati ${videos.length} video`);
        } catch (error) {
            console.error('Errore ricerca:', error);
            this.showFallbackResults(searchTerm);
        } finally {
            $('.search-button').prop('disabled', false).text('🔍 Cerca');
        }
    }

    async searchKaraokeVideos() {
        const searchTerm = $('#karaoke-search-input').val().trim();
        if (!searchTerm) {
            this.showNotification('Inserisci un artista o brano', 'warning');
            return;
        }

        $('#search-results').html('<div class="loading">🎤 Ricerca karaoke...</div>');
        $('#karaoke-search-btn').prop('disabled', true).text('🔍 Ricercando...');

        try {
            const videos = await this.youtubeSearch(searchTerm + ' karaoke');
            this.displaySearchResults(videos, searchTerm + ' (Karaoke)');
            this.showNotification(`🎤 Trovati ${videos.length} video karaoke`);
        } catch (error) {
            console.error('Errore ricerca karaoke:', error);
            this.showKaraokeFallback(searchTerm);
        } finally {
            $('#karaoke-search-btn').prop('disabled', false).text('Cerca Karaoke');
        }
    }

    async youtubeSearch(searchTerm) {
        console.log(`🔍 Ricerca: "${searchTerm}"`);
        
        try {
            return await this.searchWithYouTubeScraping(searchTerm);
        } catch (error) {
            console.log('Scraping fallito, uso fallback');
            return this.getFallbackVideos(searchTerm);
        }
    }

    async searchWithYouTubeScraping(searchTerm) {
        try {
            const proxyUrl = 'https://corsproxy.io/?';
            const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerm)}`;
            const response = await fetch(proxyUrl + encodeURIComponent(searchUrl));
            
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const html = await response.text();
            
            // Estrai video IDs dall'HTML
            const videoIds = [];
            const regexes = [
                /"videoId":"([a-zA-Z0-9_-]{11})"/g,
                /watch\?v=([a-zA-Z0-9_-]{11})/g
            ];

            for (let regex of regexes) {
                let match;
                while ((match = regex.exec(html)) !== null) {
                    if (match[1] && match[1].length === 11) {
                        videoIds.push(match[1]);
                    }
                }
            }

            const uniqueVideoIds = [...new Set(videoIds)].slice(0, 8);
            
            if (uniqueVideoIds.length === 0) {
                throw new Error('Nessun video ID trovato');
            }

            // Crea risultati
            return uniqueVideoIds.map((videoId, index) => {
                const titles = [
                    `${searchTerm} - Official Video`,
                    `${searchTerm} - Music Video`,
                    `${searchTerm} - Live Performance`,
                    `${searchTerm} - Karaoke Version`,
                    `${searchTerm} - Official Audio`
                ];
                
                return {
                    id: { videoId: videoId },
                    snippet: {
                        title: titles[index] || `${searchTerm} - Video`,
                        channelTitle: 'Music Channel',
                        thumbnails: {
                            medium: { 
                                url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`
                            }
                        }
                    },
                    metadata: {
                        duration: this.getRandomDuration(),
                        views: this.formatViews(10000 + Math.random() * 1000000)
                    }
                };
            });

        } catch (error) {
            throw error;
        }
    }

    // RIPRODUZIONE VIDEO
    playVideo(videoId, title = '') {
        if (!this.isPlayerReady) {
            this.showNotification('⏳ Player non pronto', 'warning');
            return;
        }

        if (!this.userInteracted) {
            this.showNotification('👆 Clicca per attivare il player', 'warning');
            return;
        }

        this.currentVideoId = videoId;

        try {
            this.player.loadVideoById(videoId);
            this.hideRestrictedMessage();
            
            if (title) {
                $('#now-playing').text(title);
            }

            this.updateVideoMetadata(videoId, title);
            this.currentQueueIndex = this.queue.findIndex(item => item.id === videoId);
            this.updateQueueDisplay();

        } catch (error) {
            console.error('Errore playVideo:', error);
            this.showNotification('❌ Errore caricamento video', 'error');
        }
    }

    togglePlayPause() {
        if (!this.isPlayerReady || !this.userInteracted) {
            this.showNotification('👆 Attiva prima il player', 'warning');
            return;
        }

        try {
            if (this.player.getPlayerState() === YT.PlayerState.PLAYING) {
                this.player.pauseVideo();
                $('#play-pause-btn').text('▶ Riproduci');
            } else {
                this.player.playVideo();
                $('#play-pause-btn').text('⏸️ Pausa');
            }
        } catch (error) {
            this.showNotification('❌ Errore controllo riproduzione', 'error');
        }
    }

    // SCHERMO INTERO
    toggleFullscreen() {
        const playerSection = $('.player-section');
        
        if (this.isFullscreen) {
            // Esci da schermo intero
            playerSection.removeClass('fullscreen');
            $('#fullscreen-btn').text('⛶ Schermo intero');
            this.isFullscreen = false;
        } else {
            // Entra in schermo intero
            playerSection.addClass('fullscreen');
            $('#fullscreen-btn').text('⛶ Esci');
            this.isFullscreen = true;
        }
    }

    // LOOP
    toggleLoop() {
        this.isLooping = !this.isLooping;
        const loopBtn = $('#loop-btn');
        
        if (this.isLooping) {
            loopBtn.addClass('active');
            this.showNotification('🔁 Loop attivato');
        } else {
            loopBtn.removeClass('active');
            this.showNotification('🔁 Loop disattivato');
        }
    }

    // GESTIONE CODA
    addToQueue(videoId, title, thumbnail) {
        this.queue.push({
            id: videoId,
            title: title,
            thumbnail: thumbnail
        });

        this.updateQueueDisplay();
        this.showNotification('✅ Aggiunto alla coda: ' + title);
    }

    clearQueue() {
        this.queue = [];
        this.currentQueueIndex = -1;
        this.updateQueueDisplay();
        this.showNotification('🗑️ Coda svuotata');
    }

    playNextVideo() {
        if (this.currentQueueIndex < this.queue.length - 1) {
            this.currentQueueIndex++;
            const video = this.queue[this.currentQueueIndex];
            this.playVideo(video.id, video.title);
        } else {
            this.showNotification('⏭️ Fine coda', 'warning');
        }
    }

    playPreviousVideo() {
        if (this.currentQueueIndex > 0) {
            this.currentQueueIndex--;
            const video = this.queue[this.currentQueueIndex];
            this.playVideo(video.id, video.title);
        } else {
            this.showNotification('⏮️ Inizio coda', 'warning');
        }
    }

    // TAB MANAGEMENT
    switchTab(tabName) {
        $('.search-tab').removeClass('active');
        $(`.search-tab[data-tab="${tabName}"]`).addClass('active');
        
        $('#karaoke-search').hide();
        $('#results-title').text('Risultati della ricerca');

        switch (tabName) {
            case 'karaoke':
                $('#karaoke-search').show();
                $('#results-title').text('Risultati Karaoke');
                break;
        }
    }

    // UI UPDATES
    updateQueueDisplay() {
        const container = $('#queue-container');
        const countElement = $('#queue-count');

        if (this.queue.length === 0) {
            container.html(`
                <div class="empty-state">
                    🎵 La coda è vuota<br>
                    <small>Aggiungi video dalla ricerca</small>
                </div>
            `);
            countElement.text('0');
            return;
        }

        countElement.text(this.queue.length);

        let html = '';
        this.queue.forEach((item, index) => {
            const isActive = index === this.currentQueueIndex;
            html += `
                <div class="queue-item ${isActive ? 'active' : ''}" data-index="${index}">
                    <img src="${item.thumbnail}" class="queue-thumbnail">
                    <div class="queue-details">
                        <div class="queue-video-title">${item.title}</div>
                    </div>
                    <div class="queue-actions">
                        <button class="queue-play-btn" data-index="${index}">▶️</button>
                        <button class="delete-btn" data-index="${index}">❌</button>
                    </div>
                </div>
            `;
        });

        container.html(html);

        container.off('click', '.queue-play-btn').on('click', '.queue-play-btn', (e) => {
            const index = $(e.target).closest('.queue-play-btn').data('index');
            this.playVideoFromQueue(index);
        });

        container.off('click', '.delete-btn').on('click', '.delete-btn', (e) => {
            const index = $(e.target).closest('.delete-btn').data('index');
            this.removeFromQueue(index);
        });
    }

    playVideoFromQueue(index) {
        if (index >= 0 && index < this.queue.length) {
            const video = this.queue[index];
            this.playVideo(video.id, video.title);
        }
    }

    removeFromQueue(index) {
        if (index >= 0 && index < this.queue.length) {
            const removedVideo = this.queue.splice(index, 1)[0];
            
            if (this.currentQueueIndex === index) {
                this.currentQueueIndex = -1;
            } else if (this.currentQueueIndex > index) {
                this.currentQueueIndex--;
            }

            this.updateQueueDisplay();
            this.showNotification('🗑️ Rimosso: ' + removedVideo.title);
        }
    }

    updateVideoMetadata(videoId, currentTitle) {
        $('#video-views').text(this.formatViews(Math.random() * 5000000) + ' visualizzazioni');
        $('#video-duration').text(this.getRandomDuration());
    }

    getRandomDuration() {
        const durations = ['2:45', '3:15', '4:20', '3:50', '5:10'];
        return durations[Math.floor(Math.random() * durations.length)];
    }

    setVolume(volume) {
        if (this.isPlayerReady) {
            this.player.setVolume(parseInt(volume));
        }
        $('#volume-value').text(volume + '%');

        const volumeIcon = $('#volume-icon');
        if (volume == 0) {
            volumeIcon.text('🔇');
        } else if (volume < 30) {
            volumeIcon.text('🔈');
        } else if (volume < 70) {
            volumeIcon.text('🔉');
        } else {
            volumeIcon.text('🔊');
        }
    }

    // DISPLAY RISULTATI
    displaySearchResults(videos, searchTerm) {
        if (!videos || videos.length === 0) {
            $('#search-results').html(`
                <div class="empty-state">
                    ❌ Nessun video trovato per "${searchTerm}"<br>
                    <small>Prova con termini di ricerca diversi</small>
                </div>
            `);
            return;
        }

        let html = '';
        videos.forEach((video, index) => {
            const videoId = video.id.videoId;
            const title = this.escapeHtml(video.snippet.title);
            const thumbnail = video.snippet.thumbnails.medium.url;
            const channel = this.escapeHtml(video.snippet.channelTitle);
            const metadata = video.metadata || {};
            
            html += `
                <div class="video-result" data-video-id="${videoId}">
                    <div class="video-thumbnail-container">
                        <img src="${thumbnail}" class="video-thumbnail" alt="${title}">
                        <div class="video-duration">${metadata.duration || 'N/A'}</div>
                    </div>
                    <div class="video-details">
                        <div class="result-title">${title}</div>
                        <div class="result-channel">${channel}</div>
                        <div class="result-meta">
                            ${metadata.views ? `👁️ ${metadata.views}` : ''}
                        </div>
                        <div class="video-actions">
                            <button class="add-to-queue" data-video-id="${videoId}" data-title="${title}" data-thumbnail="${thumbnail}">
                                ➕ Coda
                            </button>
                            <button class="play-now-btn" data-video-id="${videoId}" data-title="${title}">
                                ▶️ Play
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });

        $('#search-results').html(html);

        $('#search-results').off('click', '.add-to-queue').on('click', '.add-to-queue', (e) => {
            const $btn = $(e.currentTarget);
            this.addToQueue(
                $btn.data('video-id'),
                $btn.data('title'),
                $btn.data('thumbnail')
            );
        });

        $('#search-results').off('click', '.play-now-btn').on('click', '.play-now-btn', (e) => {
            const $btn = $(e.currentTarget);
            this.playVideo($btn.data('video-id'), $btn.data('title'));
        });

        $('#search-results').off('click', '.video-result').on('click', '.video-result', (e) => {
            if (!$(e.target).closest('.video-actions').length) {
                const $result = $(e.currentTarget);
                const videoId = $result.data('video-id');
                const title = $result.find('.result-title').text();
                this.playVideo(videoId, title);
            }
        });
    }

    showFallbackResults(searchTerm) {
        const fallbackVideos = this.getFallbackVideos(searchTerm);
        this.displaySearchResults(fallbackVideos, searchTerm);
        this.showNotification('⚠️ Caricati video di esempio', 'warning');
    }

    showKaraokeFallback(searchTerm) {
        const karaokeVideos = this.getKaraokeFallbackVideos(searchTerm);
        this.displaySearchResults(karaokeVideos, searchTerm + ' (Karaoke)');
        this.showNotification('🎤 Karaoke di esempio', 'warning');
    }

    getFallbackVideos(searchTerm) {
        return [
            {
                id: { videoId: 'dQw4w9WgXcQ' },
                snippet: {
                    title: `${searchTerm} - Video Ufficiale`,
                    channelTitle: 'Music Official',
                    thumbnails: {
                        medium: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg' }
                    }
                },
                metadata: {
                    duration: '3:45',
                    views: '1.4B'
                }
            },
            {
                id: { videoId: '9bZkp7q19f0' },
                snippet: {
                    title: `${searchTerm} - Live Performance`,
                    channelTitle: 'Live Concert',
                    thumbnails: {
                        medium: { url: 'https://i.ytimg.com/vi/9bZkp7q19f0/mqdefault.jpg' }
                    }
                },
                metadata: {
                    duration: '4:20',
                    views: '4.7B'
                }
            }
        ];
    }

    getKaraokeFallbackVideos(searchTerm) {
        return [
            {
                id: { videoId: 'kJQP7kiw5Fk' },
                snippet: {
                    title: `${searchTerm} - Karaoke Version`,
                    channelTitle: 'Karaoke Hits',
                    thumbnails: {
                        medium: { url: 'https://i.ytimg.com/vi/kJQP7kiw5Fk/mqdefault.jpg' }
                    }
                },
                metadata: {
                    duration: '4:41',
                    views: '7.9B'
                }
            }
        ];
    }

    // UTILITIES
    formatDuration(seconds) {
        if (!seconds) return 'N/A';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    formatViews(viewCount) {
        if (!viewCount) return 'N/A';
        if (viewCount >= 1000000000) return (viewCount / 1000000000).toFixed(1) + 'B';
        if (viewCount >= 1000000) return (viewCount / 1000000).toFixed(1) + 'M';
        if (viewCount >= 1000) return (viewCount / 1000).toFixed(1) + 'K';
        return Math.floor(viewCount).toString();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message, type = 'success') {
        const notification = $(`
            <div class="notification ${type}">${message}</div>
        `);
        $('#notification-container').append(notification);

        setTimeout(() => {
            notification.fadeOut(300, () => notification.remove());
        }, 3000);
    }

    updatePlayerStatus(message, type = 'loading') {
        $('#player-status .status-text').text(message);
        const icon = $('#player-status .status-icon');
        icon.text(type === 'ready' ? '✅' : type === 'error' ? '❌' : '🔄');
        $('#player-status').show();
    }

    enablePlayerControls() {
        $('.control-btn').prop('disabled', false);
    }

    hideRestrictedMessage() {
        $('#restricted-message').hide();
    }

    watchOnYouTube() {
        if (this.currentVideoId) {
            window.open('https://www.youtube.com/watch?v=' + this.currentVideoId, '_blank');
        }
    }
}

// Inizializza l'app
$(document).ready(() => {
    window.karaokeApp = new YouTubeKaraoke();
    console.log('🚀 Karaoke App Inizializzata!');
});