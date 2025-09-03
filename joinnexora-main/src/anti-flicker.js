/**
 * ULTIMATE ANTI-FLICKERING SOLUTION
 * This is a comprehensive, multi-layered approach that eliminates YouTube iframe flickering
 * Uses advanced techniques that are often more effective than CSS-only solutions
 */
(function() {
    'use strict';
    
    // Configuration
    const CONFIG = {
        checkInterval: 100, // Check for new videos every 100ms
        maxRetries: 10,     // Maximum attempts to stabilize a video
        stabilizationDelay: 50, // Delay between stabilization attempts
        performanceThreshold: 30 // FPS threshold to trigger stabilization
    };
    
    // Global state
    let isInitialized = false;
    let performanceMonitor = null;
    let domObserver = null;
    let stabilizationQueue = new Set();
    
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeUltimateAntiFlicker);
    } else {
        initializeUltimateAntiFlicker();
    }
    
    function initializeUltimateAntiFlicker() {
        if (isInitialized) return;
        
        console.log('🚀 Initializing ULTIMATE anti-flickering system...');
        
        // Apply all strategies immediately
        applyAllAntiFlickerStrategies();
        
        // Set up continuous monitoring
        setupContinuousMonitoring();
        
        // Set up performance monitoring
        setupPerformanceMonitoring();
        
        // Set up DOM change observation
        setupDOMObservation();
        
        // Force initial stabilization
        setTimeout(() => {
            forceStabilizeAllVideos();
        }, 1000);
        
        isInitialized = true;
        console.log('✅ ULTIMATE anti-flickering system initialized');
    }
    
    /**
     * STRATEGY 1: COMPREHENSIVE CSS INJECTION
     * Inject additional CSS rules that are more aggressive than external CSS
     */
    function applyAllAntiFlickerStrategies() {
        // Inject critical CSS rules
        injectCriticalCSS();
        
        // Apply wrapper creation
        createStableWrappers();
        
        // Apply iframe stabilization
        stabilizeAllIframes();
        
        // Apply video container stabilization
        stabilizeAllVideoContainers();
        
        // Apply HTML5 video stabilization
        stabilizeAllHTML5Videos();
    }
    
    /**
     * STRATEGY 2: CRITICAL CSS INJECTION
     * Inject CSS rules that override any conflicting styles
     */
    function injectCriticalCSS() {
        const criticalCSS = `
            /* CRITICAL ANTI-FLICKERING RULES - INJECTED VIA JAVASCRIPT */
            iframe[src*="youtube.com"],
            iframe[src*="youtu.be"],
            iframe[src*="youtube-nocookie.com"] {
                /* Force hardware acceleration */
                transform: translate3d(0, 0, 0.1px) !important;
                -webkit-transform: translate3d(0, 0, 0.1px) !important;
                
                /* Force stable rendering */
                will-change: transform !important;
                backface-visibility: hidden !important;
                -webkit-backface-visibility: hidden !important;
                
                /* Force containment */
                contain: layout style paint !important;
                isolation: isolate !important;
                
                /* Disable all animations */
                animation: none !important;
                transition: none !important;
                filter: none !important;
                
                /* Force stable positioning */
                position: relative !important;
                z-index: 1 !important;
                
                /* Prevent any external interference */
                pointer-events: auto !important;
                overflow: hidden !important;
            }
            
            /* Force stable video containers */
            .video-container,
            .video-wrapper,
            .video-stable,
            .video-isolated {
                transform: translate3d(0, 0, 0.1px) !important;
                -webkit-transform: translate3d(0, 0, 0.1px) !important;
                will-change: transform !important;
                backface-visibility: hidden !important;
                contain: layout style paint !important;
                isolation: isolate !important;
            }
            
            /* Global video stability */
            video, iframe {
                transform: translate3d(0, 0, 0.1px) !important;
                -webkit-transform: translate3d(0, 0, 0.1px) !important;
                backface-visibility: hidden !important;
                -webkit-backface-visibility: hidden !important;
            }
        `;
        
        const style = document.createElement('style');
        style.id = 'ultimate-anti-flicker-css';
        style.textContent = criticalCSS;
        document.head.appendChild(style);
    }
    
    /**
     * STRATEGY 3: STABLE WRAPPER CREATION
     * Create stable wrapper elements around videos
     */
    function createStableWrappers() {
        const videos = document.querySelectorAll('iframe[src*="youtube"], iframe[src*="youtu.be"], video');
        
        videos.forEach(video => {
            if (!video.dataset.stabilized) {
                createStableWrapper(video);
            }
        });
    }
    
    function createStableWrapper(video) {
        // Check if already wrapped
        if (video.parentElement && video.parentElement.classList.contains('ultimate-video-stable')) {
            return;
        }
        
        // Create stable wrapper
        const wrapper = document.createElement('div');
        wrapper.className = 'ultimate-video-stable';
        wrapper.style.cssText = `
            position: relative;
            z-index: 1;
            transform: translate3d(0, 0, 0.1px);
            -webkit-transform: translate3d(0, 0, 0.1px);
            will-change: transform;
            backface-visibility: hidden;
            -webkit-backface-visibility: hidden;
            contain: layout style paint;
            isolation: isolate;
            overflow: hidden;
        `;
        
        // Insert wrapper
        video.parentNode.insertBefore(wrapper, video);
        wrapper.appendChild(video);
        
        // Mark as stabilized
        video.dataset.stabilized = 'true';
        wrapper.dataset.stabilized = 'true';
        
        console.log('✅ Created stable wrapper for video element');
    }
    
    /**
     * STRATEGY 4: IFRAME STABILIZATION
     * Apply aggressive stabilization to YouTube iframes
     */
    function stabilizeAllIframes() {
        const iframes = document.querySelectorAll('iframe[src*="youtube"], iframe[src*="youtu.be"]');
        
        iframes.forEach(iframe => {
            if (!iframe.dataset.stabilized) {
                stabilizeIframe(iframe);
            }
        });
    }
    
    function stabilizeIframe(iframe) {
        // Apply critical styles
        iframe.style.cssText += `
            transform: translate3d(0, 0, 0.1px) !important;
            -webkit-transform: translate3d(0, 0, 0.1px) !important;
            will-change: transform !important;
            backface-visibility: hidden !important;
            -webkit-backface-visibility: hidden !important;
            contain: layout style paint !important;
            isolation: isolate !important;
            animation: none !important;
            transition: none !important;
            filter: none !important;
        `;
        
        // Force repaint
        forceRepaint(iframe);
        
        // Mark as stabilized
        iframe.dataset.stabilized = 'true';
        
        console.log('✅ Stabilized iframe:', iframe.src);
    }
    
    /**
     * STRATEGY 5: VIDEO CONTAINER STABILIZATION
     * Stabilize video container elements
     */
    function stabilizeAllVideoContainers() {
        const containers = document.querySelectorAll('.video-container, .video-wrapper, .video-stable, .video-isolated');
        
        containers.forEach(container => {
            if (!container.dataset.stabilized) {
                stabilizeVideoContainer(container);
            }
        });
    }
    
    function stabilizeVideoContainer(container) {
        // Apply critical styles
        container.style.cssText += `
            transform: translate3d(0, 0, 0.1px) !important;
            -webkit-transform: translate3d(0, 0, 0.1px) !important;
            will-change: transform !important;
            backface-visibility: hidden !important;
            -webkit-backface-visibility: hidden !important;
            contain: layout style paint !important;
            isolation: isolate !important;
        `;
        
        // Force repaint
        forceRepaint(container);
        
        // Mark as stabilized
        container.dataset.stabilized = 'true';
        
        console.log('✅ Stabilized video container');
    }
    
    /**
     * STRATEGY 6: HTML5 VIDEO STABILIZATION
     * Stabilize HTML5 video elements
     */
    function stabilizeAllHTML5Videos() {
        const videos = document.querySelectorAll('video');
        
        videos.forEach(video => {
            if (!video.dataset.stabilized) {
                stabilizeHTML5Video(video);
            }
        });
    }
    
    function stabilizeHTML5Video(video) {
        // Apply critical styles
        video.style.cssText += `
            transform: translate3d(0, 0, 0.1px) !important;
            -webkit-transform: translate3d(0, 0, 0.1px) !important;
            will-change: transform !important;
            backface-visibility: hidden !important;
            -webkit-backface-visibility: hidden !important;
            contain: layout style paint !important;
            isolation: isolate !important;
        `;
        
        // Force repaint
        forceRepaint(video);
        
        // Mark as stabilized
        video.dataset.stabilized = 'true';
        
        console.log('✅ Stabilized HTML5 video');
    }
    
    /**
     * STRATEGY 7: FORCE REPAINT
     * Force browser to repaint elements to stabilize rendering
     */
    function forceRepaint(element) {
        if (!element) return;
        
        // Method 1: Force layout recalculation
        element.offsetHeight;
        
        // Method 2: Force repaint with opacity
        const originalOpacity = element.style.opacity;
        element.style.opacity = '0.999';
        requestAnimationFrame(() => {
            element.style.opacity = originalOpacity || '1';
        });
        
        // Method 3: Force transform update
        const originalTransform = element.style.transform;
        element.style.transform = 'translate3d(0, 0, 0.1px)';
        requestAnimationFrame(() => {
            element.style.transform = originalTransform || 'translate3d(0, 0, 0.1px)';
        });
    }
    
    /**
     * STRATEGY 8: CONTINUOUS MONITORING
     * Continuously check for new videos and apply stabilization
     */
    function setupContinuousMonitoring() {
        setInterval(() => {
            // Check for new unstabilized videos
            const newVideos = document.querySelectorAll('iframe[src*="youtube"]:not([data-stabilized]), iframe[src*="youtu.be"]:not([data-stabilized]), video:not([data-stabilized])');
            
            if (newVideos.length > 0) {
                console.log(`🔄 Found ${newVideos.length} new videos, applying stabilization...`);
                applyAllAntiFlickerStrategies();
            }
        }, CONFIG.checkInterval);
    }
    
    /**
     * STRATEGY 9: PERFORMANCE MONITORING
     * Monitor performance and trigger stabilization if needed
     */
    function setupPerformanceMonitoring() {
        let frameCount = 0;
        let lastTime = performance.now();
        
        function countFrames(currentTime) {
            frameCount++;
            
            if (currentTime - lastTime >= 1000) {
                const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
                
                if (fps < CONFIG.performanceThreshold) {
                    console.log(`⚠️ Low FPS detected: ${fps}, triggering stabilization...`);
                    forceStabilizeAllVideos();
                }
                
                frameCount = 0;
                lastTime = currentTime;
            }
            
            performanceMonitor = requestAnimationFrame(countFrames);
        }
        
        performanceMonitor = requestAnimationFrame(countFrames);
    }
    
    /**
     * STRATEGY 10: DOM CHANGE OBSERVATION
     * Watch for dynamic content changes and apply stabilization
     */
    function setupDOMObservation() {
        domObserver = new MutationObserver((mutations) => {
            let shouldStabilize = false;
            
            mutations.forEach(mutation => {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach(node => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            if (node.matches && (node.matches('iframe[src*="youtube"], iframe[src*="youtu.be"], video') || 
                                node.querySelector('iframe[src*="youtube"], iframe[src*="youtu.be"], video'))) {
                                shouldStabilize = true;
                            }
                        }
                    });
                }
            });
            
            if (shouldStabilize) {
                console.log('🔄 DOM changes detected, applying stabilization...');
                setTimeout(() => {
                    applyAllAntiFlickerStrategies();
                }, 100);
            }
        });
        
        domObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
    }
    
    /**
     * STRATEGY 11: FORCE STABILIZATION
     * Force stabilization of all videos regardless of state
     */
    function forceStabilizeAllVideos() {
        console.log('🚀 Force stabilizing all videos...');
        
        // Remove all stabilization markers
        document.querySelectorAll('[data-stabilized]').forEach(el => {
            delete el.dataset.stabilized;
        });
        
        // Apply all strategies
        applyAllAntiFlickerStrategies();
        
        // Force repaint on all video elements
        document.querySelectorAll('iframe[src*="youtube"], iframe[src*="youtu.be"], video').forEach(video => {
            forceRepaint(video);
        });
        
        console.log('✅ Force stabilization complete');
    }
    
    /**
     * STRATEGY 12: CLEANUP AND RESET
     * Clean up and reset the system
     */
    function cleanup() {
        if (performanceMonitor) {
            cancelAnimationFrame(performanceMonitor);
        }
        
        if (domObserver) {
            domObserver.disconnect();
        }
        
        // Remove injected CSS
        const injectedCSS = document.getElementById('ultimate-anti-flicker-css');
        if (injectedCSS) {
            injectedCSS.remove();
        }
        
        isInitialized = false;
        console.log('🧹 Anti-flickering system cleaned up');
    }
    
    // Export functions for manual use
    window.ultimateAntiFlicker = {
        initialize: initializeUltimateAntiFlicker,
        applyStrategies: applyAllAntiFlickerStrategies,
        forceStabilize: forceStabilizeAllVideos,
        createWrapper: createStableWrapper,
        stabilizeIframe: stabilizeIframe,
        forceRepaint: forceRepaint,
        cleanup: cleanup,
        reinitialize: () => {
            cleanup();
            setTimeout(initializeUltimateAntiFlicker, 100);
        }
    };
    
    // Auto-reinitialize if page becomes visible
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && isInitialized) {
            console.log('🔄 Page became visible, reinitializing...');
            setTimeout(() => {
                applyAllAntiFlickerStrategies();
            }, 500);
        }
    });
    
    // Handle page unload
    window.addEventListener('beforeunload', cleanup);
    
    console.log('🎯 ULTIMATE anti-flickering system loaded and ready');
})();
