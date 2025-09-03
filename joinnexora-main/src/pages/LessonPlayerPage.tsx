// @ts-nocheck
import React, { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle, Lock, Play, SkipBack, SkipForward, Star as StarIcon, Maximize } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import api from "@/lib/api";

// YouTube Iframe API types
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface Lesson {
  id: string;
  title: string;
  description?: string;
  videoUrl: string;
  duration?: number;
}

interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string;
  user: { id: string; name: string; avatar?: string };
}

type EnrollmentProgress = { lessonId: string; watchTime?: number; completedAt?: string };
type Enrollment = {
  courseId?: string;
  course?: { id: string };
  progress?: EnrollmentProgress[];
  // ...other fields if needed
};

// Add video progress helpers
function getVideoProgressKey(courseId: string, lessonId: string, userId: string) {
  return `video_progress_${userId}_${courseId}_${lessonId}`;
}
function getVideoProgress(courseId: string, lessonId: string, userId: string): number {
  return Number(localStorage.getItem(getVideoProgressKey(courseId, lessonId, userId)) || 0);
}
function setVideoProgress(courseId: string, lessonId: string, userId: string, value: number) {
  localStorage.setItem(getVideoProgressKey(courseId, lessonId, userId), String(value));
}

// Video URL processing helpers
const isYouTubeUrl = (url: string) => url.includes('youtube.com') || url.includes('youtu.be');

const getYouTubeId = (url: string): string | null => {
  if (!url) return null;
  const regexes = [
    /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
    /[?&]v=([A-Za-z0-9_-]{6,})/
  ];
  for (const r of regexes) {
    const m = url.match(r);
    if (m && m[1]) return m[1];
  }
  return null;
};

const getGoogleDriveId = (url: string): string | null => {
  const patterns = [/\/file\/d\/([a-zA-Z0-9_-]+)/, /[?&]id=([a-zA-Z0-9_-]+)/, /\/d\/([a-zA-Z0-9_-]+)/];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const toDirectVideoUrl = (url: string): string => {
  if (!url) return url;
  if (isYouTubeUrl(url)) return '';
  const driveId = getGoogleDriveId(url);
  if (driveId) return api.mediaDrive(driveId);
  return url;
};

const isGoogleDriveUrl = (url: string) => url.includes('drive.google.com');

const getGoogleDriveEmbedUrl = (url: string): string => {
  const driveId = getGoogleDriveId(url);
  if (driveId) {
    return `https://drive.google.com/file/d/${driveId}/preview`;
  }
  return url;
};

const LessonPlayerPage = () => {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const userId = localStorage.getItem("userId") || "guest";
  const [lesson, setLesson] = useState<Lesson | null>(() => (location.state as { lesson?: Lesson } | undefined)?.lesson || null);
  const [allLessons, setAllLessons] = useState<Lesson[]>(() => (location.state as { allLessons?: Lesson[] } | undefined)?.allLessons || []);
  const [loading, setLoading] = useState(true);
  const [completedLessons, setCompletedLessonsState] = useState<string[]>([]);
  const [videoProgress, setVideoProgressState] = useState<number>(() => lesson ? getVideoProgress(courseId!, lesson.id, userId) : 0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [useIframeFallback, setUseIframeFallback] = useState(false); // kept for legacy; not used for Drive
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoTotalSeconds, setVideoTotalSeconds] = useState<number>(0);
  const [serverWatchTime, setServerWatchTime] = useState<number>(0);
  const lastSyncedSecondRef = useRef<number>(0);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lessonCompleted, setLessonCompleted] = useState(false);

  // YouTube player state
  const [youTubePlayer, setYouTubePlayer] = useState<any>(null);
  const [youTubePlayerReady, setYouTubePlayerReady] = useState(false);
  const [youTubeDuration, setYouTubeDuration] = useState<number>(0);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentLessonIdRef = useRef<string | null>(null);

  // Video URL processing - moved here to be available for useEffect hooks
  const videoUrlStr = lesson?.videoUrl || "";
  const normalizedVideoUrl = toDirectVideoUrl(videoUrlStr);
  const youTubeId = getYouTubeId(videoUrlStr);
  // const driveIdForFallback = getGoogleDriveId(videoUrlStr);

  // Define all callback functions at the top level to avoid React hooks rule violations
  const markCompleted = useCallback(async (fullSeconds: number) => {
    if (!lesson) return;
    const token = localStorage.getItem('token');
    if (token && courseId) {
      await fetch(api.enrollmentProgress(courseId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ lessonId: lesson.id, watchTime: fullSeconds })
      }).catch(() => {});
    }
    if (!completedLessons.includes(lesson.id)) {
      setCompletedLessonsState([...completedLessons, lesson.id]);
      window.dispatchEvent(new Event('lesson-progress-updated'));
    }
    if (fullSeconds > 0) {
      setVideoProgress(courseId!, lesson.id, userId, fullSeconds);
      setVideoProgressState(fullSeconds);
    }
    // Set lesson as completed to show black overlay
    setLessonCompleted(true);
  }, [lesson, courseId, completedLessons, userId]);

  const handleSkip = useCallback((seconds: number) => {
    const el = videoRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(el.duration || 0, (el.currentTime || 0) + seconds));
    try { el.currentTime = next; } catch {}
  }, []);

  const handleVideoEnd = useCallback(() => {
    const full = Math.floor((videoTotalSeconds) || (lesson?.duration ? lesson.duration * 60 : 0));
    markCompleted(full);
  }, [videoTotalSeconds, lesson?.duration, markCompleted]);

  const handleVideoEnded = useCallback(() => {
    const full = Math.floor(videoRef.current?.duration || videoTotalSeconds || (lesson?.duration ? lesson.duration * 60 : 0));
    markCompleted(full);
  }, [videoTotalSeconds, lesson?.duration, markCompleted]);

  const handleLoadedMetadata = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const duration = Math.floor(e.currentTarget.duration || 0);
    if (duration > 0) setVideoTotalSeconds(duration);
    const localLast = getVideoProgress(courseId!, lesson!.id, userId);
    const resumeFrom = Math.max(localLast, serverWatchTime);
    if (resumeFrom > 0 && (duration === 0 || resumeFrom < duration)) {
      try { e.currentTarget.currentTime = resumeFrom; } catch {}
    }
  }, [courseId, lesson, userId, serverWatchTime]);

  const handleSeeked = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const current = e.currentTarget.currentTime;
    setVideoProgress(courseId!, lesson!.id, userId, current);
    setVideoProgressState(current);
    const token = localStorage.getItem('token');
    if (token && courseId && lesson) {
      const currentSec = Math.floor(current);
      lastSyncedSecondRef.current = currentSec;
      fetch(api.enrollmentProgress(courseId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ lessonId: lesson.id, watchTime: currentSec })
      }).catch(() => {});
    }
  }, [courseId, lesson, userId]);

  const handlePause = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const current = e.currentTarget.currentTime;
    setVideoProgress(courseId!, lesson!.id, userId, current);
    setVideoProgressState(current);
    const token = localStorage.getItem('token');
    if (token && courseId && lesson) {
      fetch(api.enrollmentProgress(courseId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ lessonId: lesson.id, watchTime: Math.floor(current) })
      }).catch(() => {});
    }
  }, [courseId, lesson, userId]);

  const handleError = useCallback(() => {
    setVideoError('Failed to load video. Please check the link or try again.');
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  const handleSkipBackward = useCallback(() => {
    handleSkip(-10);
  }, [handleSkip]);

  const handleSkipForward = useCallback(() => {
    handleSkip(10);
  }, [handleSkip]);

  const handleWatchAgain = useCallback(() => {
    setLessonCompleted(false);
    // Reset video progress for this lesson
    if (courseId && lesson) {
      setVideoProgress(courseId, lesson.id, userId, 0);
      setVideoProgressState(0);
    }
    // If it's a YouTube video, restart it
    if (youTubePlayer && youTubePlayerReady) {
      youTubePlayer.seekTo(0);
      youTubePlayer.playVideo();
    }
  }, [courseId, lesson, userId, youTubePlayer, youTubePlayerReady]);

  const handleNextLesson = useCallback((nextLessonId: string, allLessonsArray: Lesson[]) => {
    setLessonCompleted(false);
    navigate(`/course/${courseId}/lesson/${nextLessonId}`, { 
      state: { lesson: allLessonsArray.find(l => l.id === nextLessonId), allLessons: allLessonsArray } 
    });
  }, [courseId, navigate]);

  // Fullscreen functionality
  const handleFullscreen = useCallback(() => {
    const videoContainer = document.querySelector('.video-container') as HTMLElement;
    if (videoContainer) {
      if (!document.fullscreenElement) {
        videoContainer.requestFullscreen().then(() => {
          setIsFullscreen(true);
        }).catch(err => {
          console.error('Error entering fullscreen:', err);
        });
      } else {
        document.exitFullscreen().then(() => {
          setIsFullscreen(false);
        }).catch(err => {
          console.error('Error exiting fullscreen:', err);
        });
      }
    }
  }, []);

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Reset lesson completed state when lesson changes
  useEffect(() => {
    setLessonCompleted(false);
  }, [lessonId]);

  const handleReviewSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewSubmitting(true);
    setReviewError(null);
    if (!courseId) {
      setReviewError("Course Not Found");
      setReviewSubmitting(false);
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(api.reviews, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        },
        body: JSON.stringify({ courseId, rating: reviewRating, comment: reviewComment })
      });
      let data;
      try {
        data = await res.json();
      } catch (jsonErr) {
        // If response is not JSON, show generic error
        setReviewError("Unexpected server error. Please try again later.");
        setReviewSubmitting(false);
        return;
      }
      if (res.ok && data.success) {
        // Transform the review data to match the expected structure with user object
        const newReview = {
          ...data.data,
          user: {
            id: data.data.studentId,
            name: data.data.userName || 'Unknown User'
          }
        };
        setReviews([newReview, ...reviews]);
        setReviewRating(0);
        setReviewComment("");
        setHasReviewed(true);
        setShowReviewModal(false);
        const reviewedKey = courseId && userId ? `reviewed_${courseId}_${userId}` : '';
        if (reviewedKey) localStorage.setItem(reviewedKey, "1");
        navigate(`/course/${courseId}`); // Redirect after review
        window.location.reload();
      } else {
        setReviewError(data.message || "Failed to submit review");
      }
    } catch (err) {
      setReviewError("Failed to submit review");
    }
    setReviewSubmitting(false);
  }, [courseId, reviewRating, reviewComment, reviews, navigate, userId]);

  const handleStarClick = useCallback((star: number) => {
    setReviewRating(star);
  }, []);

  const handleCommentChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setReviewComment(e.target.value);
  }, []);

  // YouTube player functions
  const initializeYouTubePlayer = useCallback((videoId: string) => {
    if (!window.YT) {
      // Load YouTube Iframe API if not already loaded
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        createYouTubePlayer(videoId);
      };
    } else {
      createYouTubePlayer(videoId);
    }
  }, []);

  const createYouTubePlayer = useCallback((videoId: string) => {
    if (!window.YT) return;

    const player = new window.YT.Player('youtube-player', {
      height: '100%',
      width: '100%',
      videoId: videoId,
      playerVars: {
        autoplay: 0,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        iv_load_policy: 3,
        cc_load_policy: 0,
        playsinline: 1,
        fs: 0,
        hl: 'en',
        color: 'white',
        wmode: 'opaque',
        disablekb: 0,
        autohide: 1,
        enablejsapi: 1,
        origin: typeof window !== 'undefined' ? window.location.origin : undefined,
        start: Math.floor(videoProgress),
        // Hide title, share button, and other overlays
        showinfo: 0,
        title: 0,
        byline: 0,
        portrait: 0,
        badge: 0,
        share: 0,
        loop: 0,
        annotations: 0,
        // Disable end screen suggestions
        endscreen: 0,
        end: 0,
        suggestedQuality: 'default'
      },
      events: {
        onReady: (event: any) => {
          setYouTubePlayerReady(true);
          setYouTubePlayer(event.target);
          const duration = event.target.getDuration();
          setYouTubeDuration(duration);
          setVideoTotalSeconds(duration);
          
          // Start progress tracking
          startProgressTracking();
          
          // Resume from saved progress
          if (videoProgress > 0 && videoProgress < duration) {
            event.target.seekTo(videoProgress);
          }
        },
        onStateChange: (event: any) => {
          // YouTube player state: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (video cued)
          if (event.data === window.YT.PlayerState.ENDED) {
            handleVideoEnd();
          } else if (event.data === window.YT.PlayerState.PAUSED) {
            const currentTime = event.target.getCurrentTime();
            handlePause({ currentTarget: { currentTime } } as any);
          }
        },
        onError: () => {
          setVideoError('Failed to load YouTube video. Please check the link or try again.');
        }
      }
    });
  }, [videoProgress, handleVideoEnd, handlePause]);

  const startProgressTracking = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    progressIntervalRef.current = setInterval(() => {
      if (youTubePlayer && youTubePlayerReady) {
        try {
          const currentTime = youTubePlayer.getCurrentTime();
          if (currentTime > 0 && Math.abs(currentTime - videoProgress) > 1) {
            setVideoProgressState(currentTime);
            const lessonIdForSave = currentLessonIdRef.current;
            if (lessonIdForSave && courseId) {
              setVideoProgress(courseId, lessonIdForSave, userId, currentTime);
            }
            
            // Sync with server every 10 seconds
            const currentSec = Math.floor(currentTime);
            if (currentSec % 10 === 0 && currentSec !== lastSyncedSecondRef.current) {
              lastSyncedSecondRef.current = currentSec;
              const token = localStorage.getItem('token');
              const lessonIdForServer = currentLessonIdRef.current;
              if (token && courseId && lessonIdForServer) {
                fetch(api.enrollmentProgress(courseId), {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({ lessonId: lessonIdForServer, watchTime: currentSec })
                }).catch(() => {});
              }
            }
          }
        } catch (error) {
          console.error('Error tracking YouTube progress:', error);
        }
      }
    }, 1000); // Update every second
  }, [youTubePlayer, youTubePlayerReady, videoProgress, courseId, userId]);

  const cleanupYouTubePlayer = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (youTubePlayer) {
      try {
        youTubePlayer.destroy();
      } catch (error) {
        console.error('Error destroying YouTube player:', error);
      }
      setYouTubePlayer(null);
      setYouTubePlayerReady(false);
    }
  }, [youTubePlayer]);

  // Track HTML5 video progress continuously
  const handleTimeUpdate = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const current = e.currentTarget.currentTime;
    setVideoProgress(courseId!, lesson!.id, userId, current);
    setVideoProgressState(current);
    const currentSec = Math.floor(current);
    if (currentSec % 10 === 0 && currentSec !== lastSyncedSecondRef.current) {
      lastSyncedSecondRef.current = currentSec;
      const token = localStorage.getItem('token');
      if (token && courseId && lesson) {
        fetch(api.enrollmentProgress(courseId), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ lessonId: lesson.id, watchTime: currentSec })
        }).catch(() => {});
      }
    }
  }, [courseId, lesson, userId]);

  // Check if user has reviewed the course from backend
  const checkReviewed = useCallback(async () => {
    if (!courseId) return;
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await fetch(api.userCourseReview(courseId), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHasReviewed(!!(data && data.success && data.data));
      }
    } catch (error) {
      console.error('Error checking review status:', error);
    }
  }, [courseId]);

  // Initialize YouTube player when component mounts or YouTube ID changes
  useEffect(() => {
    if (youTubeId && !youTubePlayer) {
      initializeYouTubePlayer(youTubeId);
    }
  }, [youTubeId, youTubePlayer, initializeYouTubePlayer]);

  // Cleanup YouTube player when component unmounts
  useEffect(() => {
    return () => {
      cleanupYouTubePlayer();
    };
  }, [cleanupYouTubePlayer]);

  // Track current lesson id in a ref for stable saving inside intervals
  useEffect(() => {
    currentLessonIdRef.current = lesson?.id || null;
  }, [lesson?.id]);

  // When lesson changes, reset progress state and sync counters
  useEffect(() => {
    if (!lesson || !courseId) return;
    const local = getVideoProgress(courseId, lesson.id, userId);
    const combined = Math.max(local, serverWatchTime || 0);
    setVideoProgressState(combined);
    lastSyncedSecondRef.current = -1;
    setYouTubeDuration(0);
    setVideoTotalSeconds(0);
  }, [courseId, lesson?.id, userId, serverWatchTime]);

  // Recreate YouTube player whenever the video id (or lesson) changes to avoid stale intervals
  useEffect(() => {
    // Always clean up any existing player and interval before switching
    cleanupYouTubePlayer();
    if (youTubeId) {
      initializeYouTubePlayer(youTubeId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youTubeId, lesson?.id]);

  // Check if user has reviewed the course
  useEffect(() => {
    if (courseId) {
      checkReviewed();
    }
  }, [courseId]);

  const init = useCallback(async () => {
    const state = location.state as { lesson?: Lesson; allLessons?: Lesson[] } | undefined;
    console.log('🎥 LessonPlayerPage Init Debug:', { courseId, lessonId, state });
    setLoading(true);
    try {
      if (state?.lesson) {
        console.log('✅ Using lesson from navigation state:', state.lesson);
        setLesson(state.lesson);
        if (state?.allLessons) {
          setAllLessons(state.allLessons);
        }
      } else if (courseId && lessonId) {
        console.log('⚡ Fallback: fetching lesson data from API');
        // Fallback: fetch sections then lessons to find the lesson by id
        const token = localStorage.getItem('token');
        console.log('🔑 Token present:', !!token);
        
        const secRes = await fetch(api.courseSections(courseId), { 
          headers: { Authorization: token ? `Bearer ${token}` : '' } 
        });
        console.log('📂 Sections response status:', secRes.status);
        
        if (secRes.ok) {
          const secData = await secRes.json();
          const sections = Array.isArray(secData.data) ? secData.data : [];
          console.log('📂 Found sections:', sections.length);
          
          let foundLesson = null;
          let allLessonsFound: Lesson[] = [];
          
          for (const s of sections) {
            console.log(`🔍 Checking section ${s.id} for lessons`);
            const lsRes = await fetch(api.courseLessons(courseId, s.id), { 
              headers: { Authorization: token ? `Bearer ${token}` : '' } 
            });
            
            if (!lsRes.ok) {
              console.warn(`⚠️ Failed to fetch lessons for section ${s.id}:`, lsRes.status);
              continue;
            }
            
            const lsData = await lsRes.json();
            const lessons = Array.isArray(lsData.data) ? lsData.data : [];
            console.log(`📝 Section ${s.id} has ${lessons.length} lessons`);
            allLessonsFound.push(...lessons);
            
            const found = lessons.find((l: any) => l.id === lessonId);
            if (found) {
              console.log('🎯 Found target lesson:', found);
              foundLesson = found;
            }
          }
          
          if (foundLesson) {
            setLesson(foundLesson);
            setAllLessons(allLessonsFound);
          } else {
            console.error('❌ Lesson not found in any section:', lessonId);
          }
        } else {
          console.error('❌ Failed to fetch sections:', secRes.status);
        }
      } else {
        console.error('❌ Missing courseId or lessonId:', { courseId, lessonId });
      }
    } catch (err) {
      console.error('💥 Error initializing lesson:', err);
    } finally {
      setLoading(false);
    }
  }, [courseId, lessonId, location.state]);

  useEffect(() => {
    init();
  }, [init]);

  // Fetch progress from backend on mount
  const fetchProgress = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || !courseId) return;
    const res = await fetch(api.enrollmentProgress(courseId), {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        const progressArr = Array.isArray(data.data.progress) ? data.data.progress : [];
        setCompletedLessonsState(progressArr.map((p: { lessonId: string }) => p.lessonId));
        if (lessonId) {
          const current = progressArr.find((p: { lessonId: string; watchTime?: number }) => p.lessonId === lessonId);
          if (current && typeof current.watchTime === 'number') {
            setServerWatchTime(Number(current.watchTime) || 0);
            setVideoProgressState(prev => Math.max(prev, Number(current.watchTime) || 0));
          }
        }
      }
    }
  }, [courseId, lessonId, userId]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  const fetchReviews = useCallback(async () => {
    if (!courseId) return;
    try {
      const res = await fetch(api.courseReviews(courseId));
      const data = await res.json();
      if (data.success) {
        setReviews(data.data || []);
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
    }
  }, [courseId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Remove canReview function and replace with a simple check
  const allLessonsArr: Lesson[] = allLessons.length > 0 ? allLessons : lesson ? [lesson] : [];
  const allCompleted = allLessonsArr.length > 0 && allLessonsArr.every((l: Lesson) => completedLessons.includes(l.id));

  useEffect(() => {
    if (!courseId || !userId) return;
    if (allCompleted && !hasReviewed) setShowReviewModal(true);
    else setShowReviewModal(false);
  }, [allCompleted, hasReviewed, courseId, userId]);

  // Only show review modal if allCompleted && !hasReviewed
  useEffect(() => {
    if (allCompleted && !hasReviewed) setShowReviewModal(true);
    else setShowReviewModal(false);
  }, [allCompleted, hasReviewed]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        Loading...
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold mb-4">Lesson not found</h1>
          <p className="text-muted-foreground">
            Could not load lesson data. This might be a temporary issue.
          </p>
          <div className="space-x-2">
            <Button onClick={() => navigate(`/course/${courseId}`)}>
              Back to Course
            </Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
          {/* Debug info for development */}
          {import.meta.env.DEV && (
            <div className="mt-4 p-4 bg-muted rounded text-left text-sm">
              <strong>Debug Info:</strong>
              <pre>{JSON.stringify({ courseId, lessonId, hasState: !!location.state }, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Sidebar lesson list logic
  const flatLessons: Lesson[] = allLessons.length > 0 ? allLessons : [lesson];
  const currentIdx = flatLessons.findIndex(l => l.id === lesson.id);
  const isFirst = currentIdx === 0;
  const prevCompleted = isFirst || completedLessons.includes(flatLessons[currentIdx - 1]?.id);
  const isUnlocked = isFirst || prevCompleted;
  const isCompleted = completedLessons.includes(lesson.id);

  // Prefer metadata duration; fallback to saved duration
  const progressDuration = youTubeDuration || videoTotalSeconds || (lesson.duration ? lesson.duration * 60 : 0);
  const progressPercent = progressDuration ? Math.min(100, (videoProgress / progressDuration) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-80 bg-white border-r p-6 hidden md:block">
        <h2 className="text-xl font-bold mb-4">Course Lessons</h2>
        <ul className="space-y-2">
          {flatLessons.map((l, idx) => {
            const lIsCompleted = completedLessons.includes(l.id);
            const lIsFirst = idx === 0;
            const lPrevCompleted = lIsFirst || completedLessons.includes(flatLessons[idx - 1]?.id);
            const lIsUnlocked = lIsFirst || lPrevCompleted;
            const lProgress = getVideoProgress(courseId!, l.id, userId);
            // For sidebar, prefer stored duration fallback to 0
            const lDuration = l.duration ? l.duration * 60 : 0;
            const lPercent = lDuration ? Math.min(100, (lProgress / lDuration) * 100) : 0;
            return (
              <li key={l.id} className={`flex flex-col gap-1 rounded px-3 py-2 ${l.id === lesson.id ? "bg-primary/10" : ""}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {lIsCompleted ? <CheckCircle className="h-4 w-4 text-green-500" /> : lIsUnlocked ? <Play className="h-4 w-4 text-primary" /> : <Lock className="h-4 w-4 text-muted-foreground" />}
                    <span className="text-sm font-medium">{l.title}</span>
                  </div>
                  {lIsUnlocked ? (
                    <button
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-all duration-150 ${l.id === lesson.id ? "bg-primary text-white" : "bg-primary/10 text-primary hover:bg-primary/20"}`}
                      onClick={() => navigate(`/course/${courseId}/lesson/${l.id}`, { state: { lesson: l, allLessons: flatLessons } })}
                    >
                      {lIsCompleted ? "Play again" : "Play"}
                    </button>
                  ) : (
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Locked</span>
                  )}
                </div>
                {/* Per-video progress bar */}
                <div className="w-full h-1 bg-gray-200 rounded-full mt-1">
                  <div
                    className="h-1 rounded-full bg-primary transition-all duration-200"
                    style={{ width: `${lPercent}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground">{lDuration ? `${lPercent.toFixed(0)}% watched` : '0% watched'}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {/* Main player */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Hide Header and Footer, show only a back button at the top */}
        <div className="w-full flex items-center p-4 bg-background border-b">
          <Button variant="outline" onClick={() => navigate(`/course/${courseId}?enrolled=1`)}>
            Back to Course
          </Button>
        </div>
        <div className="container mx-auto px-4 py-8 flex flex-col items-center">
          <Card className="p-6 space-y-6 w-full max-w-3xl">
            <h1 className="text-2xl font-bold">{lesson.title}</h1>
            <div className="relative w-full">
              <div className="relative rounded-2xl overflow-hidden bg-black">
                {youTubeId ? (
                  // YouTube player container for Iframe API
                  <div className="relative w-full max-h-[70vh] rounded-2xl overflow-hidden bg-black video-container" style={{ height: '70vh', minHeight: 400 }}>
                    <div
                      id="youtube-player"
                      className="w-full h-full"
                      style={{
                        transform: 'translateZ(0)',
                        backfaceVisibility: 'hidden',
                        willChange: 'auto'
                      }}
                    />
                    {/* NEW: Top blocks for title and share button */}
                    <div className="title-block"></div>
                    <div className="share-block"></div>
                    
                    {/* Fullscreen button for YouTube videos - positioned in bottom-right, avoiding black overlays */}
                    <div className="absolute bottom-2 right-[45%] z-[10005]">
                      <Button size="sm" variant="secondary" onClick={handleFullscreen} title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"} className="bg-white/90 text-black hover:bg-white shadow-lg border">
                        <Maximize className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    {/* Black overlays are now always visible via CSS */}
                    
                    {/* Lesson completion overlay - prevents YouTube suggestions */}
                    {lessonCompleted && (
                      <div className="absolute inset-0 bg-black z-[10010] flex items-center justify-center lesson-completion-overlay">
                        <div className="text-center text-white lesson-completion-content">
                          <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500 check-circle" />
                          <h3 className="text-xl font-bold mb-2">Lesson Completed!</h3>
                          <p className="text-gray-300 mb-4">Great job! You've completed this lesson.</p>
                          <div className="flex gap-3 justify-center">
                            <Button 
                              variant="outline" 
                              onClick={handleWatchAgain}
                              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                            >
                              Watch Again
                            </Button>
                            {currentIdx < flatLessons.length - 1 && (
                              <Button 
                                onClick={() => handleNextLesson(flatLessons[currentIdx + 1].id, flatLessons)}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                Next Lesson
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : !useIframeFallback ? (
                  isGoogleDriveUrl(videoUrlStr) ? (
                    // Google Drive iframe embed - no flickering
                    <div className="relative w-full max-h-[70vh] rounded-2xl overflow-hidden bg-black video-container" style={{ height: '70vh', minHeight: 400 }}>
                      <iframe
                        src={getGoogleDriveEmbedUrl(videoUrlStr)}
                        className="w-full h-full border-0"
                        allowFullScreen
                        title="Google Drive Video"
                        style={{
                          transform: 'translateZ(0)',
                          backfaceVisibility: 'hidden',
                          willChange: 'auto'
                        }}
                      />
                      
                      {/* Lesson completion overlay for Google Drive videos */}
                      {lessonCompleted && (
                        <div className="absolute inset-0 bg-black z-[10010] flex items-center justify-center lesson-completion-overlay">
                          <div className="text-center text-white lesson-completion-content">
                            <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500 check-circle" />
                            <h3 className="text-xl font-bold mb-2">Lesson Completed!</h3>
                            <p className="text-gray-300 mb-4">Great job! You've completed this lesson.</p>
                            <div className="flex gap-3 justify-center">
                              <Button 
                                variant="outline" 
                                onClick={handleWatchAgain}
                                className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                              >
                                Watch Again
                            </Button>
                              {currentIdx < flatLessons.length - 1 && (
                                <Button 
                                  onClick={() => handleNextLesson(flatLessons[currentIdx + 1].id, flatLessons)}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  Next Lesson
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    // Regular HTML5 video for non-Google Drive sources
                    <div className="relative w-full max-h-[70vh] rounded-2xl overflow-hidden bg-black video-container" style={{ height: '70vh', minHeight: 400 }}>
                      <video
                        ref={videoRef}
                        controls
                        className="w-full h-full object-contain"
                        style={{ 
                          // Maximum anti-flickering properties
                          transform: 'translate3d(0, 0, 0)', 
                          backfaceVisibility: 'hidden',
                          willChange: 'transform',
                          contain: 'layout style paint'
                        }}
                        onEnded={handleVideoEnded}
                        onLoadedMetadata={handleLoadedMetadata}
                        onSeeked={handleSeeked}
                        onTimeUpdate={handleTimeUpdate}
                        onPause={handlePause}
                        onError={handleError}
                        preload="metadata"
                        playsInline
                        controlsList="nodownload"
                        crossOrigin="anonymous"
                        muted={false}
                        autoPlay={false}
                        // Additional anti-flickering attributes
                        disablePictureInPicture
                        disableRemotePlayback
                        // Prevent unwanted behaviors
                        onContextMenu={handleContextMenu}
                        onDoubleClick={handleDoubleClick}
                      >
                        <source src={normalizedVideoUrl} type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                      
                      {/* Lesson completion overlay for HTML5 videos */}
                      {lessonCompleted && (
                        <div className="absolute inset-0 bg-black z-[10010] flex items-center justify-center lesson-completion-overlay">
                          <div className="text-center text-white lesson-completion-content">
                            <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500 check-circle" />
                            <h3 className="text-xl font-bold mb-2">Lesson Completed!</h3>
                            <p className="text-gray-300 mb-4">Great job! You've completed this lesson.</p>
                            <div className="flex gap-3 justify-center">
                              <Button 
                                variant="outline" 
                                onClick={handleWatchAgain}
                                className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                              >
                                Watch Again
                              </Button>
                              {currentIdx < flatLessons.length - 1 && (
                                <Button 
                                  onClick={() => handleNextLesson(flatLessons[currentIdx + 1].id, flatLessons)}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  Next Lesson
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                ) : (
                  <div className="w-full h-[70vh] min-h-[400px] flex items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                    {videoError || 'Video unavailable'}
                  </div>
                )}
                {!useIframeFallback && !youTubeId && !isGoogleDriveUrl(videoUrlStr) && (
                  <div className="absolute bottom-4 left-4 flex space-x-2">
                    <Button size="icon" variant="secondary" onClick={handleSkipBackward} title="Back 10s">
                      <SkipBack className="w-5 h-5" />
                    </Button>
                    <Button size="icon" variant="secondary" onClick={handleSkipForward} title="Forward 10s">
                      <SkipForward className="w-5 h-5" />
                    </Button>
                  </div>
                )}

                {isGoogleDriveUrl(videoUrlStr) && (
                  <div className="absolute bottom-4 left-4">
                    <div className="bg-black/70 text-white px-3 py-2 rounded-lg text-sm">
                      ⚠️ Google Drive videos don't support progress tracking
                    </div>
                  </div>
                )}
              </div>
            </div>
            {/* Current video progress bar */}
            <div className="w-full mt-2">
              <div className="flex items-center gap-2">
                <div className="w-full h-2 bg-gray-200 rounded-full">
                  <div
                    className="h-2 rounded-full bg-primary transition-all duration-200"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground min-w-[48px] text-right">
                  {progressDuration ? `${progressPercent.toFixed(0)}%` : '0%'}
                </span>
              </div>
              {progressDuration > 0 && (
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {`${Math.floor(videoProgress/60)}:${String(Math.floor(videoProgress%60)).padStart(2,'0')} / ${Math.floor(progressDuration/60)}:${String(progressDuration%60).padStart(2,'0')}`}
                </div>
              )}
            </div>
            {lesson.description && <p className="text-muted-foreground">{lesson.description}</p>}
            {isCompleted && <div className="text-green-600 font-semibold flex items-center gap-2"><CheckCircle className="w-4 h-4" /> Completed</div>}
          </Card>
        </div>
        {/* Footer is removed */}
      </div>
      <Dialog open={showReviewModal && !hasReviewed} onOpenChange={setShowReviewModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Leave a Review</DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={handleReviewSubmit}
          >
            <div className="flex items-center gap-2">
              {[1,2,3,4,5].map(star => (
                <button
                  type="button"
                  key={star}
                  onClick={() => handleStarClick(star)}
                  className={star <= reviewRating ? "text-amber-400" : "text-gray-300"}
                  aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                >
                  <StarIcon className="h-7 w-7 fill-current" />
                </button>
              ))}
              <span className="ml-2 text-sm">{reviewRating > 0 ? `${reviewRating} / 5` : "Rate this course"}</span>
            </div>
            <textarea
              className="w-full border rounded p-2 mt-2"
              rows={3}
              placeholder="Write your review..."
              value={reviewComment}
              onChange={handleCommentChange}
              required
            />
            <div className="flex items-center gap-4">
              <Button type="submit" disabled={reviewSubmitting || reviewRating === 0}>
                {reviewSubmitting ? "Submitting..." : "Submit Review"}
              </Button>
              {reviewError && <span className="text-red-500 text-sm">{reviewError}</span>}
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LessonPlayerPage;