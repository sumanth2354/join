import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, Star, Play, Lock, CheckCircle, BookOpen, Award, Calendar, Globe, Zap, Target } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import AdCard from '@/components/layout/AdCard';
import { Star as StarIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import FreelanceForm from '@/components/ui/freelance-form';
import api from "@/lib/api";
import { toast } from "sonner";

// Course data for different courses
const coursesData = {
  1: {
    id: "1",
    title: "Complete Video Editing Masterclass 2024",
    subtitle: "Master Professional Video Editing with Industry-Standard Tools",
    description: "Transform your creative vision into stunning visual stories. This comprehensive course covers everything from basic editing principles to advanced color grading and motion graphics.",
    price: "₹4,999",
    originalPrice: "₹9,999",
    instructor: {
      name: "Sarah Johnson",
      title: "Senior Video Editor at Netflix",
      avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5f5?w=100&h=100&fit=crop&crop=face",
      experience: "8+ years"
    },
    rating: 4.9,
    students: 1234,
    duration: "12 hours",
    lessons: 45,
    level: "Beginner",
    language: "English",
    lastUpdated: "December 2024",
    image: "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=800&h=400&fit=crop",
    category: "Creative"
  },
  2: {
    id: "2",
    title: "Full Stack Web Development Bootcamp",
    subtitle: "Build Modern Web Applications with React, Node.js, and MongoDB",
    description: "Learn to build complete web applications from scratch using modern technologies. This comprehensive course covers frontend, backend, and database development.",
    price: "₹7,999",
    originalPrice: "₹14,999",
    instructor: {
      name: "Mike Chen",
      title: "Senior Full Stack Developer at Google",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face",
      experience: "10+ years"
    },
    rating: 4.8,
    students: 2156,
    duration: "24 hours",
    lessons: 89,
    level: "Intermediate",
    language: "English",
    lastUpdated: "December 2024",
    image: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&h=400&fit=crop",
    category: "Programming"
  },
  3: {
    id: "3",
    title: "Digital Marketing Mastery Course",
    subtitle: "Learn SEO, Social Media Marketing, and Paid Advertising",
    description: "Master the art of digital marketing with proven strategies that work. Learn to drive traffic, generate leads, and grow businesses online.",
    price: "₹3,999",
    originalPrice: "₹7,999",
    instructor: {
      name: "Emma Davis",
      title: "Digital Marketing Director at HubSpot",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face",
      experience: "7+ years"
    },
    rating: 4.7,
    students: 987,
    duration: "16 hours",
    lessons: 67,
    level: "Beginner",
    language: "English",
    lastUpdated: "December 2024",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop",
    category: "Marketing"
  },
  4: {
    id: "4",
    title: "UI/UX Design Fundamentals",
    subtitle: "Create Beautiful and User-Friendly Interfaces",
    description: "Learn modern design principles and create stunning user interfaces. Master Figma, user research, and design thinking methodologies.",
    price: "₹5,999",
    originalPrice: "₹11,999",
    instructor: {
      name: "Lisa Park",
      title: "Senior UX Designer at Apple",
      avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop&crop=face",
      experience: "9+ years"
    },
    rating: 4.9,
    students: 1567,
    duration: "18 hours",
    lessons: 72,
    level: "Beginner",
    language: "English",
    lastUpdated: "December 2024",
    image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&h=400&fit=crop",
    category: "Design"
  },
  5: {
    id: "5",
    title: "Data Science with Python Mastery",
    subtitle: "Analyze Data, Build ML Models, and Create Visualizations",
    description: "Become a data scientist and learn to extract insights from data. Master Python, pandas, machine learning, and data visualization libraries.",
    price: "₹9,999",
    originalPrice: "₹19,999",
    instructor: {
      name: "David Wilson",
      title: "Lead Data Scientist at Microsoft",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face",
      experience: "12+ years"
    },
    rating: 4.6,
    students: 892,
    duration: "32 hours",
    lessons: 128,
    level: "Advanced",
    language: "English",
    lastUpdated: "December 2024",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=400&fit=crop",
    category: "Data Science"
  },
  6: {
    id: "6",
    title: "Business Strategy & Leadership",
    subtitle: "Develop Strategic Thinking and Leadership Skills",
    description: "Learn to lead teams and make strategic business decisions. Develop essential leadership skills for modern business environments.",
    price: "₹4,499",
    originalPrice: "₹8,999",
    instructor: {
      name: "Jennifer Adams",
      title: "Business Strategy Consultant",
      avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&h=100&fit=crop&crop=face",
      experience: "15+ years"
    },
    rating: 4.8,
    students: 743,
    duration: "14 hours",
    lessons: 56,
    level: "Intermediate",
    language: "English",
    lastUpdated: "December 2024",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=400&fit=crop",
    category: "Business"
  }
};

const isYouTubeUrl = (url: string) => url.includes('youtube.com') || url.includes('youtu.be');
const isUploadedFile = (url: string) => url.startsWith('file://') || url.startsWith('http://localhost') || url.startsWith('https://example.com');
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
  if (isUploadedFile(url)) return url; // Handle uploaded files
  const driveId = getGoogleDriveId(url);
  if (driveId) return `https://drive.google.com/uc?export=download&id=${driveId}`;
  return url;
};

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (document.getElementById('razorpay-sdk')) return resolve(true);
    const script = document.createElement('script');
    script.id = 'razorpay-sdk';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

// Progress helpers
function getProgressKey(courseId: string, userId: string) {
  return `progress_${userId}_${courseId}`;
}
function getCompletedLessons(courseId: string, userId: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(getProgressKey(courseId, userId)) || "[]");
  } catch {
    return [];
  }
}

// Add review types
interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string;
  user: { id: string; name: string; avatar?: string };
}

const CourseDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEnrolledParam = searchParams.get('enrolled') === '1';
  const [isEnrolledApi, setIsEnrolledApi] = useState(false);
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);

  // Check enrollment status from API on mount
  useEffect(() => {
    const checkEnrollment = async () => {
      try {
        const token = localStorage.getItem("token");
        console.log('🔍 Course Detail Debug - Token from localStorage:', token);
        console.log('🔍 Course Detail Debug - Full Authorization header:', token ? `Bearer ${token}` : "");
        
        if (!token) {
          // If no token, user is not enrolled (not logged in)
          console.log('🔍 Course Detail Debug - No token found, user is not enrolled');
          setIsEnrolledApi(false);
          setEnrollmentLoading(false);
          return;
        }
        
        const res = await fetch(api.myCourses, {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('🔍 Course Detail Debug - Response status:', res.status);
        console.log('🔍 Course Detail Debug - Response ok:', res.ok);
        
        if (res.ok) {
          const data = await res.json();
          console.log('🔍 Course Detail Debug - Response data:', data);
          console.log('🔍 Course Detail Debug - Current course ID:', id);
          console.log('🔍 Course Detail Debug - Looking for enrollment with courseId or course.id matching:', id);
          
          const enrollment = data.data?.find((e: any) => e.id === id || e.courseId === id || e.course?.id === id);
          setIsEnrolledApi(!!enrollment);
          
          // Check if course is completed
          if (enrollment) {
            setIsCourseCompleted(!!enrollment.completedAt);

          }
        }
      } catch (error) {
        console.error("Error checking enrollment:", error);
      } finally {
        setEnrollmentLoading(false);
      }
    };
    checkEnrollment();
  }, [id]);

  // Check if user has already applied for freelance for this course
  useEffect(() => {
    if (id) {
      const hasApplied = localStorage.getItem(`freelance_applied_${id}`);
      setHasAppliedForFreelance(!!hasApplied);
    }
  }, [id]);
  const [course, setCourse] = useState<any>(null);
  const [firstLessonId, setFirstLessonId] = useState<string | null>(null);
  const [sections, setSections] = useState<any[]>([]);
  const [lessonsBySection, setLessonsBySection] = useState<{ [sectionId: string]: any[] }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const userId = localStorage.getItem("userId") || "guest";



  // Progress state
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [completionRate, setCompletionRate] = useState<number>(0);
  const [completedAt, setCompletedAt] = useState<string | null>(null);
  // Fetch progress from backend on mount and when lesson progress is updated
  useEffect(() => {
    async function fetchProgress() {
      const token = localStorage.getItem("token");
      if (!token || !id) return;
      const res = await fetch(api.enrollmentProgress(id), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        console.log('🔍 Course Detail Debug - Progress data:', data);
        const progress = data.data?.progress || [];
        const isCompleted = data.data?.isCompleted || false;
        const completedAtDate = data.data?.completedAt;
        
        console.log('🔍 Course Detail Debug - Progress:', progress);
        console.log('🔍 Course Detail Debug - Is completed:', isCompleted);
        console.log('🔍 Course Detail Debug - Completed at:', completedAtDate);
        
        setCompletedLessons(progress.map((p: any) => p.lessonId));
        setCompletedAt(completedAtDate);
        
        // If course is completed, mark all lessons as completed
        if (isCompleted) {
          console.log('🔍 Course Detail Debug - Course is completed, unlocking all lessons');
          // We'll handle this in the render logic by checking completedAt
        }
        
        // Calculate completion rate
        const totalLessons = Object.values(lessonsBySection).flat().length;
        if (totalLessons > 0) {
          const completedCount = isCompleted ? totalLessons : progress.length;
          const rate = Math.round((completedCount / totalLessons) * 100);
          console.log('🔍 Course Detail Debug - Completion rate:', rate, '% (', completedCount, '/', totalLessons, ')');
          setCompletionRate(rate);
        }
      }
    }
    fetchProgress();
    // Listen for lesson progress updates
    const handler = () => fetchProgress();
    window.addEventListener("lesson-progress-updated", handler);
    return () => {
      window.removeEventListener("lesson-progress-updated", handler);
    };
  }, [id, userId]);

  // Refresh progress when page becomes visible (user returns from lesson)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Page became visible, refresh progress
        const token = localStorage.getItem("token");
        if (token && id) {
          fetch(api.enrollmentProgress(id), {
            headers: { Authorization: `Bearer ${token}` }
          })
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              const progress = data.data?.progress || [];
              setCompletedLessons(progress.map((p: any) => p.lessonId));
              const isCompleted = data.data?.isCompleted || false;
              setCompletedAt(data.data?.completedAt);
              
              // Calculate completion rate
              const totalLessons = Object.values(lessonsBySection).flat().length;
              if (totalLessons > 0) {
                const completedCount = isCompleted ? totalLessons : progress.length;
                const rate = Math.round((completedCount / totalLessons) * 100);
                setCompletionRate(rate);
              }
            }
          })
          .catch(console.error);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [id, lessonsBySection]);

  // Fetch course, sections, and lessons
  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        console.log('🔍 Course Detail Debug - Starting fetchAll for course ID:', id);
        
        // Fetch course details
        console.log('🔍 Course Detail Debug - Fetching course details from:', api.course(id));
        const courseRes = await fetch(api.course(id));
        console.log('🔍 Course Detail Debug - Course response status:', courseRes.status);
        console.log('🔍 Course Detail Debug - Course response ok:', courseRes.ok);
        const courseData = await courseRes.json();
        console.log('🔍 Course Detail Debug - Course data:', courseData);
        
        // Fetch sections
        console.log('🔍 Course Detail Debug - Fetching sections from:', api.courseSections(id));
        const sectionsRes = await fetch(api.courseSections(id));
        console.log('🔍 Course Detail Debug - Sections response status:', sectionsRes.status);
        console.log('🔍 Course Detail Debug - Sections response ok:', sectionsRes.ok);
        const sectionsData = await sectionsRes.json();
        console.log('🔍 Course Detail Debug - Sections data:', sectionsData);
        
        if (courseRes.ok && courseData.success) {
          console.log('🔍 Course Detail Debug - Setting course:', courseData.data);
          console.log('🔍 Course Detail Debug - introThumbnailUrl:', courseData.data.introThumbnailUrl);
          console.log('🔍 Course Detail Debug - Full course object keys:', Object.keys(courseData.data));
          setCourse(courseData.data);
        }
        
        if (sectionsRes.ok && sectionsData.success) {
          console.log('🔍 Course Detail Debug - Processing sections with lessons');
          const sectionsWithLessons = await Promise.all(
            sectionsData.data.map(async (section: any) => {
              console.log('🔍 Course Detail Debug - Fetching lessons for section:', section.id);
              const lessonsRes = await fetch(api.courseLessons(id, section.id));
              console.log('🔍 Course Detail Debug - Lessons response status for section', section.id, ':', lessonsRes.status);
              console.log('🔍 Course Detail Debug - Lessons response ok for section', section.id, ':', lessonsRes.ok);
              const lessonsData = await lessonsRes.json();
              console.log('🔍 Course Detail Debug - Lessons data for section', section.id, ':', lessonsData);
              
              return {
                ...section,
                lessons: lessonsData.success ? lessonsData.data : []
              };
            })
          );
          console.log('🔍 Course Detail Debug - Final sections with lessons:', sectionsWithLessons);
          setSections(sectionsWithLessons);
          
          // Update lessonsBySection state
          const newLessonsBySection = {};
          sectionsWithLessons.forEach((section: any) => {
            newLessonsBySection[section.id] = section.lessons || [];
          });
          setLessonsBySection(newLessonsBySection);
        }
      } catch (error) {
        console.error("🔍 Course Detail Debug - Error fetching course data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
    window.scrollTo(0, 0);
  }, [id]);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Fetch reviews
  useEffect(() => {
    if (!id) return;
    console.log('🔍 Course Detail Debug - Fetching reviews from:', api.courseReviews(id));
    fetch(api.courseReviews(id))
      .then(res => {
        console.log('🔍 Course Detail Debug - Reviews response status:', res.status);
        console.log('🔍 Course Detail Debug - Reviews response ok:', res.ok);
        return res.json();
      })
      .then(data => {
        console.log('🔍 Course Detail Debug - Reviews data:', data);
        console.log('🔍 Course Detail Debug - Reviews data.data:', data.data);
        if (data.success && data.data) {
          console.log('🔍 Course Detail Debug - Individual review structure:', data.data[0]);
          setReviews(data.data || []);
        }
      })
      .catch(error => {
        console.error("🔍 Course Detail Debug - Error fetching reviews:", error);
      });
  }, [id]);

  // Calculate average rating
  const averageRating = reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) : 0;

  // Open review modal automatically when eligible
  useEffect(() => {
    // if (canReview) setShowReviewModal(true); // Removed as per edit hint
  }, []); // Removed canReview dependency

  // Add state for certificate
  const [certificateLoading, setCertificateLoading] = useState(false);
  const [certificateError, setCertificateError] = useState<string | null>(null);
  const [certificateRequested, setCertificateRequested] = useState(false);
  const [isCourseCompleted, setIsCourseCompleted] = useState(false);

  // Add state for freelance form
  const [showFreelanceForm, setShowFreelanceForm] = useState(false); // Added state
  const [hasAppliedForFreelance, setHasAppliedForFreelance] = useState(false); // Added state for tracking freelance application

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Loading...</h1>
            <p className="text-muted-foreground">Please wait while we load the course details.</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Course Not Found</h1>
            <p className="text-muted-foreground">{error || "The course you're looking for doesn't exist."}</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const features = [
    `${course.duration} of on-demand video content`,
    `${course.lessons} comprehensive lessons`,
    "Downloadable resources and project files",
    "Certificate of completion",
    "Lifetime access to course materials",
    "Mobile and desktop compatibility",
    "Private community access",
    "30-day money-back guarantee"
  ];

  const curriculum = [
    { 
      id: 1,
      title: "Course Introduction & Setup", 
      duration: "12 min", 
      locked: false,
      description: "Welcome to the course and software installation guide"
    },
    { 
      id: 2,
      title: `Understanding ${course.category} Fundamentals`, 
      duration: "28 min", 
      locked: true,
      description: `Learn the core concepts of ${course.category.toLowerCase()}`
    },
    { 
      id: 3,
      title: "Basic Techniques and Methods", 
      duration: "45 min", 
      locked: true,
      description: "Master the fundamental techniques"
    },
    { 
      id: 4,
      title: "Advanced Concepts", 
      duration: "38 min", 
      locked: true,
      description: "Dive deeper into advanced topics"
    },
    { 
      id: 5,
      title: "Practical Projects", 
      duration: "1hr 15min", 
      locked: true,
      description: "Apply your knowledge with hands-on projects"
    },
    { 
      id: 6,
      title: "Professional Techniques", 
      duration: "52 min", 
      locked: true,
      description: "Learn industry-standard practices"
    },
    { 
      id: 7,
      title: "Advanced Applications", 
      duration: "1hr 8min", 
      locked: true,
      description: "Explore advanced use cases and applications"
    },
    { 
      id: 8,
      title: "Final Project & Certification", 
      duration: "1hr 22min", 
      locked: true,
      description: "Complete your final project and get certified"
    }
  ];

  const skills = [
    course.category,
    `${course.category} Tools`,
    "Project Management",
    "Problem Solving",
    "Best Practices"
  ];

  const requirements = [
    "Computer with Windows 10/macOS 10.14 or later",
    "At least 8GB RAM (16GB recommended)",
    "Internet connection for video streaming",
    "Basic computer skills"
  ];

  const handleRequestCertificate = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error("Please login to request certificate");
      return;
    }
    
    try {
      const response = await fetch(api.requestCertificate, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          courseId: course.id
        })
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        toast.success(data.message || "Certificate request sent successfully! You will receive your certificate via email soon.");
      } else {
        toast.error(data.message || "Failed to request certificate");
      }
    } catch (error) {
      console.error('Certificate request error:', error);
      toast.error("Failed to request certificate");
    }
  };

  const handleBuyNow = async () => {
    console.log('🔍 Payment Button Debug - handleBuyNow called');
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    let userId = null;
    try {
      if (userStr) {
        const userObj = JSON.parse(userStr);
        userId = userObj.id;
      }
    } catch {}
    console.log('🔍 Payment Button Debug - Token:', !!token, 'UserId:', !!userId);
    console.log('🔍 Payment Button Debug - Token value:', token);
    console.log('🔍 Payment Button Debug - Token starts with real-jwt-token-:', token?.startsWith('real-jwt-token-'));
    console.log('🔍 Payment Button Debug - User string:', userStr);
    if (!token || !userId) {
      console.log('🔍 Payment Button Debug - No auth, redirecting to login');
      // Reset loading state before redirecting
      setPaymentLoading(false);
      window.location.href = `/login?redirect=/course/${course.id}`;
      return;
    }
    console.log('🔍 Payment Button Debug - Setting payment loading to true');
    setPaymentLoading(true);
    try {
      console.log('🔍 Payment Debug - Creating order for course:', id);
      console.log('🔍 Payment Debug - Course price:', course.price);
      
      // Load Razorpay script first
      await loadRazorpayScript();
      
      const res = await fetch(api.createOrder, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        },
        body: JSON.stringify({
          courseId: id,
          amount: course.price
        })
      });
      
      console.log('🔍 Payment Debug - Response status:', res.status);
      console.log('🔍 Payment Debug - Response ok:', res.ok);
      
      const data = await res.json();
      console.log('🔍 Payment Debug - Response data:', data);
      
      if (res.ok && data.success) {
        console.log('🔍 Payment Debug - Order created successfully:', data.order);
        
        const options = {
          key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_live_R7cOKlvNdHkvTa',
          amount: data.order.amount,
          currency: data.order.currency,
          name: "Join Nexora",
          description: `Payment for ${course.title}`,
          order_id: data.order.id,
          handler: async function (response: any) {
            console.log('🔍 Payment Debug - Payment response:', response);
            try {
              console.log('🔍 Payment Debug - Verification request - Token being sent:', token);
              console.log('🔍 Payment Debug - Verification request - Authorization header:', token ? `Bearer ${token}` : "");
              const verifyRes = await fetch(api.verifyPayment, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: token ? `Bearer ${token}` : ""
                },
                body: JSON.stringify({
                  paymentId: response.razorpay_payment_id,
                  orderId: data.order.id,
                  signature: response.razorpay_signature,
                  courseId: id
                })
              });
              const verifyData = await verifyRes.json();
              console.log('🔍 Payment Debug - Verification response:', verifyData);
              
              if (verifyRes.ok && verifyData.success) {
                toast.success("Payment successful! You can now access the course.");
                setIsEnrolledApi(true); // Update state to reflect enrollment
                window.location.href = `/course/${id}`;
              } else {
                toast.error("Payment verification failed");
              }
            } catch (error) {
              console.error('🔍 Payment Debug - Verification error:', error);
              toast.error("Payment verification failed");
            }
          },
          prefill: {
            name: userStr ? JSON.parse(userStr).name : '',
            email: userStr ? JSON.parse(userStr).email : ''
          }
        };
        
        // @ts-ignore
        const rzp = new window.Razorpay(options);
        rzp.open();
        
        // Reset loading state after opening Razorpay
        setPaymentLoading(false);
      } else {
        console.error('🔍 Payment Debug - Order creation failed:', data);
        toast.error(data.message || 'Failed to create payment order');
        setPaymentLoading(false);
      }
    } catch (err) {
      console.error('🔍 Payment Debug - Error creating order:', err);
      setPaymentLoading(false);
      toast.error('Failed to initiate payment.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative py-16 md:py-24 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-20 right-20 w-32 h-32 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 left-20 w-40 h-40 bg-accent/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Course Info */}
            <div className="space-y-6 animate-fade-in">
              <div className="space-y-4">
                <Badge className="bg-gradient-to-r from-primary to-primary/80 text-white px-4 py-2">
                  🎯 {course.category}
                </Badge>
                <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                  {course.title}
                </h1>
                <p className="text-xl text-muted-foreground leading-relaxed">
                  {course.subtitle}
                </p>
              </div>

              <div className="flex items-center space-x-6 text-sm">
                <div className="flex items-center space-x-2">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold">{course.rating}</span>
                  <span className="text-muted-foreground">({(typeof course.students === 'number' ? course.students : (course.enrollmentCount || 0)).toLocaleString()} students)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>{course.duration}</span>
                </div>
                <Badge variant="outline">{course.level}</Badge>
              </div>

              <div className="flex items-center space-x-4">
                {course.instructor?.avatar && (
                  <img
                    src={course.instructor.avatar}
                    alt={course.instructor.name}
                    className="w-12 h-12 rounded-full border-2 border-primary/20"
                  />
                )}
                <div>
                  <p className="font-semibold">{course.instructor?.name || 'Instructor'}</p>
                  <p className="text-sm text-muted-foreground">{course.instructor?.title || ''}</p>
                </div>
              </div>
            </div>

            {/* Course Preview */}
            <div className="relative group animate-fade-in" style={{ animationDelay: '200ms' }}>

              <div className="relative aspect-video rounded-2xl overflow-hidden shadow-2xl border border-primary/20">
                {course.introThumbnailUrl ? (
                  // Show Introduction Thumbnail Banner
                  <div className="w-full h-full">
                    <img
                      src={course.introThumbnailUrl}
                      alt={`${course.title} Introduction Banner`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : course.previewVideoUrl ? (
                  (() => {
                    console.log('🔍 Video Debug - previewVideoUrl:', course.previewVideoUrl);
                    const id = getGoogleDriveId(course.previewVideoUrl);
                    const isUploaded = isUploadedFile(course.previewVideoUrl);
                    console.log('🔍 Video Debug - Google Drive ID:', id, 'Is Uploaded:', isUploaded);
                    
                    if (isUploaded) {
                      // Handle uploaded video files
                      return (
                        <video
                          ref={videoRef}
                          src={course.previewVideoUrl}
                          controls
                          className="w-full h-full object-cover"
                          onPlay={() => setIsVideoPlaying(true)}
                          onPause={() => setIsVideoPlaying(false)}
                          controlsList="nodownload"
                        />
                      );
                    } else if (id) {
                      // Handle Google Drive videos - exact copy from working LessonPlayerPage
                      const embedUrl = `https://drive.google.com/file/d/${id}/preview`;
                      console.log('🔍 Video Debug - Using LessonPlayerPage approach:', embedUrl);
                      
                      return (
                        <div className="relative w-full max-h-[70vh] rounded-2xl overflow-hidden bg-black video-container" style={{ height: '70vh', minHeight: 400 }}>
                          <iframe
                            src={embedUrl}
                            className="w-full h-full border-0"
                            allowFullScreen
                            title="Google Drive Video"
                            style={{
                              transform: 'translateZ(0)',
                              backfaceVisibility: 'hidden',
                              willChange: 'auto'
                            }}
                          />
                        </div>
                      );
                    } else {
                      // Fallback for other video URLs
                      return (
                        <video
                          ref={videoRef}
                          src={course.previewVideoUrl}
                          controls
                          className="w-full h-full object-cover"
                          onPlay={() => setIsVideoPlaying(true)}
                          onPause={() => setIsVideoPlaying(false)}
                          controlsList="nodownload"
                        />
                      );
                    }
                  })()
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-100">
                    <div className="text-center">
                      <div className="text-6xl mb-4">🖼️</div>
                      <div className="text-lg font-medium text-gray-600">No Introduction Content</div>
                      <div className="text-sm text-gray-500 mt-2">Add a thumbnail banner or video in Course Builder</div>
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Course Description */}
            <Card className="p-8 border-primary/10 shadow-lg animate-fade-in" style={{ animationDelay: '400ms' }}>
              <h2 className="text-2xl font-bold mb-4">About This Course</h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                {course.description}
              </p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-4 bg-primary/5 rounded-lg">
                  <BookOpen className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="text-sm font-semibold">{course.totalDuration || 0}</div>
                  <div className="text-xs text-muted-foreground">Minutes</div>
                </div>
                <div className="text-center p-4 bg-primary/5 rounded-lg">
                  <Clock className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="text-sm font-semibold">{course.level}</div>
                  <div className="text-xs text-muted-foreground">Level</div>
                </div>
                <div className="text-center p-4 bg-primary/5 rounded-lg">
                  <Users className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="text-sm font-semibold">
                    {(() => {
                      const count = course.enrollmentCount || 0;
                      console.log('🔍 Course Detail Debug - Course object:', course);
                      console.log('🔍 Course Detail Debug - Enrollment count:', count, 'Type:', typeof count);
                      console.log('🔍 Course Detail Debug - Course ID:', course.id);
                      return count.toLocaleString();
                    })()}
                  </div>
                  <div className="text-xs text-muted-foreground">Students</div>
                </div>
                <div className="text-center p-4 bg-primary/5 rounded-lg">
                  <Award className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="text-sm font-semibold">{course.ratingAverage || 0}</div>
                  <div className="text-xs text-muted-foreground">Rating</div>
                </div>
              </div>

              {course.whatYouWillLearn && course.whatYouWillLearn.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">What You'll Learn</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {course.whatYouWillLearn.map((skill: string, index: number) => (
                      <div key={index} className="flex items-center space-x-3">
                        <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                        <span className="text-sm">{skill}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}<br></br>

              {course.prerequisites && course.prerequisites.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Requirements</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {course.prerequisites.map((requirement: string, index: number) => (
                      <div key={index} className="flex items-center space-x-3">
                        <CheckCircle className="h-5 w-5 text-blue-500 flex-shrink-0" />
                        <span className="text-sm">{requirement}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            {/* Course Curriculum */}
            <Card className="p-8 border-primary/10 shadow-lg animate-fade-in" style={{ animationDelay: '600ms' }}>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Course Content</h2>
                <Badge variant="outline">Curriculum</Badge>
              </div>
              <div className="space-y-6">
                {sections.length === 0 && <div className="text-muted-foreground">No sections yet.</div>}
                {sections.map((section) => (
                  <div key={section.id} className="mb-4">
                    <h3 className="font-semibold text-lg mb-2">{section.title}</h3>
                    {lessonsBySection[section.id]?.length === 0 && <div className="text-muted-foreground ml-4">No lessons yet.</div>}
                    <ul className="space-y-2">
                      {lessonsBySection[section.id]?.map((lesson: any, idx: number) => {
                        // Find the flat index of this lesson in the course
                        const allLessons = Object.values(lessonsBySection).flat();
                        const allLessonsCompleted = allLessons.length > 0 && allLessons.every((l: any) => completedLessons.includes(l.id));
                        const flatIdx = allLessons.findIndex((l: any) => l.id === lesson.id);
                        const isCompleted = completedLessons.includes(lesson.id);
                        const isFirst = flatIdx === 0;
                        const prevCompleted = isFirst || completedLessons.includes(allLessons[flatIdx - 1]?.id);
                        // If course is completed (has completedAt date), all lessons should be unlocked
                        const courseCompleted = !!completedAt;
                        const isUnlocked = courseCompleted || allLessonsCompleted || isFirst || prevCompleted;
                        let buttonText = "Play";
                        if (isCompleted) buttonText = "Re-watch";
                        else if (isUnlocked) buttonText = "Play";
                        else buttonText = "Locked";
                        return (
                          <li key={lesson.id} className="flex items-center justify-between bg-muted/30 rounded p-3 shadow-sm">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 flex items-center justify-center rounded-full bg-primary/10">
                                {isCompleted ? <CheckCircle className="h-5 w-5 text-green-500" /> : isUnlocked ? <Play className="h-5 w-5 text-primary" /> : <Lock className="h-5 w-5 text-muted-foreground" />}
                              </div>
                              <div>
                                <div className="font-medium">{lesson.title}</div>
                                <div className="text-sm text-muted-foreground">{lesson.description}</div>
                                <div className="flex items-center space-x-2 mt-1">
                                  {lesson.videoUrl && (
                                    <Badge variant="secondary" className="text-xs">
                                      {isUploadedFile(lesson.videoUrl) ? '📁 Uploaded Video' : '🎥 Video'}
                                    </Badge>
                                  )}
                                  {lesson.duration && (
                                    <span className="text-xs text-muted-foreground">
                                      ⏱️ {lesson.duration} min
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <span className="text-xs text-muted-foreground">{lesson.duration} min</span>
                              {(isEnrolledParam || isEnrolledApi) && isUnlocked ? (
                                <Button size="sm" onClick={() => navigate(`/course/${course.id}/lesson/${lesson.id}`, { state: { lesson, allLessons } })}>
                                  {buttonText}
                                </Button>
                              ) : (
                                <div className="flex items-center space-x-1">
                                  <Lock className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-xs bg-muted px-2 py-0.5 rounded">Locked</span>
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
              {sections.length > 0 && Object.values(lessonsBySection).flat().length > 0 && (
                <div className="flex justify-end mt-6">
                  {(() => {
                    const allLessons = Object.values(lessonsBySection).flat();
                    const allLessonsCompleted = allLessons.length > 0 && allLessons.every((l: any) => completedLessons.includes(l.id));
                    console.log('🔍 Certificate Debug - All lessons:', allLessons.map(l => l.id));
                    console.log('🔍 Certificate Debug - Completed lessons:', completedLessons);
                    console.log('🔍 Certificate Debug - All lessons completed:', allLessonsCompleted);
                    console.log('🔍 Certificate Debug - Certificate loading:', certificateLoading);
                    return (
                      <div className="space-y-4">
                        {certificateRequested ? (
                          <div className="space-y-4">
                            <div className="flex items-center space-x-3">
                              <div className="flex-1">
                                <div className="text-green-600 text-sm font-medium flex items-center space-x-2">
                                  <CheckCircle className="h-4 w-4" />
                                  <span>Your certificate will be sent to your email by admin</span>
                                </div>
                              </div>
                              <Button
                                disabled={true}
                                variant="outline"
                                className="text-muted-foreground"
                              >
                                Certificate Requested
                              </Button>
                            </div>
                            
                            {/* Apply Freelance button - check if already applied */}
                            {hasAppliedForFreelance ? (
                              <div className="flex items-center space-x-3">
                                <div className="flex-1">
                                  <div className="text-blue-600 text-sm font-medium flex items-center space-x-2">
                                    <CheckCircle className="h-4 w-4" />
                                    <span>You already applied for freelance opportunities. Please wait till we get back to you.</span>
                                  </div>
                                </div>
                                <Button
                                  disabled={true}
                                  variant="outline"
                                  className="text-muted-foreground"
                                >
                                  Application Submitted
                                </Button>
                              </div>
                            ) : (
                              <Button
                                onClick={() => setShowFreelanceForm(true)}
                                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg"
                              >
                                🚀 Apply for Freelance Opportunities
                              </Button>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Button
                              disabled={allLessons.length === 0 || !allLessonsCompleted || certificateLoading}
                              onClick={async () => {
                                setCertificateLoading(true);
                                setCertificateError(null);
                                try {
                                  const token = localStorage.getItem("token");
                                  
                                  // First, request certificate generation
                                  const res = await fetch(api.requestCertificate, {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                      Authorization: token ? `Bearer ${token}` : ""
                                    },
                                    body: JSON.stringify({ courseId: id })
                                  });
                                  const data = await res.json();
                                  
                                  if (res.ok && data.success) {
                                    toast.success("Certificate request sent to admin! You will receive your certificate via email soon.");
                                    setCertificateRequested(true);
                                    
                                    // Show certificate number if available
                                    if (data.certificateNumber) {
                                      toast.info(`Certificate ID: ${data.certificateNumber}`);
                                    }
                                    
                                  } else if (res.status === 409) {
                                    // Certificate already requested
                                    toast.info(data.message || "Certificate already requested for this course");
                                    setCertificateRequested(true);
                                    
                                    // Show certificate number if available
                                    if (data.certificateNumber) {
                                      toast.info(`Certificate ID: ${data.certificateNumber}`);
                                    }
                                    
                                  } else {
                                    toast.error(data.message || "Failed to request certificate");
                                  }
                                } catch (error) {
                                  toast.error("Failed to request certificate");
                                } finally {
                                  setCertificateLoading(false);
                                }
                              }}
                              className="w-full"
                            >
                              {certificateLoading ? 'Sending Request...' : 'Request Certificate'}
                            </Button>
                            
                            {/* Apply Freelance button - check if already applied */}
                            {hasAppliedForFreelance ? (
                              <div className="flex items-center space-x-3">
                                <div className="flex-1">
                                  <div className="text-blue-600 text-sm font-medium flex items-center space-x-2">
                                    <CheckCircle className="h-4 w-4" />
                                    <span>You already applied for freelance opportunities. Please wait till admin gets back to you.</span>
                                  </div>
                                </div>
                                <Button
                                  disabled={true}
                                  variant="outline"
                                  className="text-muted-foreground"
                                >
                                  Application Submitted
                                </Button>
                              </div>
                            ) : (
                              <Button
                                disabled={allLessons.length === 0 || !allLessonsCompleted}
                                onClick={() => setShowFreelanceForm(true)}
                                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg"
                              >
                                🚀 Apply for Freelance Opportunities
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {certificateError && (
                <div className="mt-2 text-red-500 text-sm">{certificateError}</div>
              )}
            </Card>

            {/* Course Reviews */}
            <Card className="p-8 border-primary/10 shadow-lg animate-fade-in" style={{ animationDelay: '900ms' }}>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Course Reviews</h2>
                <div className="flex items-center space-x-2">
                  <StarIcon className="h-6 w-6 text-amber-400 fill-amber-400" />
                  <span className="text-xl font-semibold">{averageRating.toFixed(1)}</span>
                  <span className="text-muted-foreground">({reviews.length} reviews)</span>
                </div>
              </div>
              <div className="space-y-6">
                {reviews.length === 0 && <div className="text-muted-foreground">No reviews yet. Be the first to review this course!</div>}
                {reviews.map((review) => {
                  console.log('🔍 Course Detail Debug - Rendering review:', review);
                  console.log('🔍 Course Detail Debug - Review user object:', review.user);
                  console.log('🔍 Course Detail Debug - Review user name:', review.user?.name);
                  return (
                    <div key={review.id} className="flex items-start gap-4 p-4 bg-background rounded-lg border border-primary/10">
                      <img
                        src={review.user?.avatar || "/placeholder.svg"}
                        alt={review.user?.name || "User"}
                        className="w-10 h-10 rounded-full object-cover border"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold">{review.user?.name || "User"}</span>
                          <span className="flex items-center gap-1 text-amber-400">
                            {[...Array(review.rating)].map((_, i) => <StarIcon key={i} className="h-4 w-4 fill-current" />)}
                          </span>
                          <span className="text-xs text-muted-foreground ml-2">{new Date(review.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="text-muted-foreground text-sm">{review.comment}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Sidebar - Purchase Card */}
          {/* Only show the sidebar card if not on the learning page (?enrolled=1 is NOT present) */}
          {!isEnrolledParam ? (
            <div className="lg:col-span-1">
              <Card className="sticky top-4 p-6 border-primary/20 shadow-xl bg-gradient-to-br from-card to-primary/5 animate-fade-in" style={{ animationDelay: '1000ms' }}>
                <div className="text-center space-y-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-center space-x-3">
                      <span className="text-3xl font-bold text-primary">{course.price}</span>
                      <span className="text-lg text-muted-foreground line-through">{course.originalPrice}</span>
                    </div>
                    {isEnrolledApi && isCourseCompleted ? (
                      <Badge className="bg-gradient-to-r from-green-500 to-green-600 text-white">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Course Completed!
                      </Badge>
                    ) : (
                      <Badge className="bg-gradient-to-r from-green-500 to-green-600 text-white">
                        50% OFF - Limited Time
                      </Badge>
                    )}
                  </div>
                  {/* Show loading spinner while checking enrollment */}
                  {enrollmentLoading ? (
                    <div className="flex justify-center items-center py-6">
                      <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    </div>
                  ) : (
                    <>
                      {isEnrolledApi && isCourseCompleted ? (
                    <Button
                      onClick={handleRequestCertificate}
                      size="lg"
                      className="w-full text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-r from-green-500 to-green-600"
                      disabled={certificateLoading}
                    >
                      {certificateLoading ? (
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : (
                        <>
                          <Award className="h-5 w-5 mr-2" />
                          Get Certificate
                        </>
                      )}
                    </Button>
                  ) : isEnrolledApi ? (
                    <Button
                      onClick={() => navigate('/dashboard')}
                      size="lg"
                      className="w-full text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-r from-primary to-primary/80"
                    >
                      <Play className="h-5 w-5 mr-2" />
                      Continue Learning
                    </Button>
                  ) : (
                    <Button
                      onClick={() => {
                        console.log('🔍 Payment Button Debug - Button clicked, paymentLoading:', paymentLoading);
                        if (!paymentLoading) {
                          handleBuyNow();
                        }
                      }}
                      size="lg"
                      className="w-full text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 bg-gradient-to-r from-primary to-primary/80"
                      disabled={paymentLoading}
                    >
                      {paymentLoading ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span className="ml-2">Processing...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="h-5 w-5 mr-2" />
                          Buy Now
                        </>
                      )}
                    </Button>
                  )}
                    </>
                  )}
                  <div className="text-center text-sm text-muted-foreground space-y-2">
                    <p>30-day money-back guarantee</p>
                    <div className="flex items-center justify-center space-x-4 text-xs">
                      <div className="flex items-center space-x-1">
                        <Globe className="h-3 w-3" />
                        <span>{course.language}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>Updated {course.lastUpdated}</span>
                      </div>
                    </div>
                  </div>
                  {course.courseIncludes && course.courseIncludes.length > 0 && (
                    <div className="border-t pt-4">
                      <h4 className="font-semibold mb-3">This Course Includes:</h4>
                      <ul className="space-y-2 text-sm">
                        {course.courseIncludes.map((feature: string, index: number) => (
                          <li key={index} className="flex items-center space-x-2">
                            <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="border-t pt-4">
                    <h4 className="font-semibold mb-2">Instructor</h4>
                    <div className="flex items-center space-x-3">
                      {course.instructor?.avatar && (
                        <img
                          src={course.instructor.avatar}
                          alt={course.instructor.name}
                          className="w-10 h-10 rounded-full"
                        />
                      )}
                      <div className="text-left">
                        <p className="font-medium text-sm">{course.instructor?.name || 'Instructor'}</p>
                        {course.instructor?.title && (
                          <p className="text-xs text-muted-foreground">{course.instructor.title}</p>
                        )}
                        {course.instructor?.bio && (
                          <p className="text-xs text-muted-foreground mt-1">{course.instructor.bio}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          ) : (
            <div className="lg:col-span-1">
              <AdCard />
            </div>
          )}
        </div>
      </div>
      
                        {/* Freelance Application Form */}
                  <FreelanceForm
                    isOpen={showFreelanceForm}
                    onClose={() => setShowFreelanceForm(false)}
                    courseTitle={course?.title}
                    onSuccess={() => {
                      setHasAppliedForFreelance(true);
                      // Store in localStorage to persist the application status
                      if (id) {
                        localStorage.setItem(`freelance_applied_${id}`, 'true');
                      }
                    }}
                  />
      
      <Footer />
    </div>
  );
};

export default CourseDetailPage;
