import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useParams } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader as DialogH, DialogTitle as DialogT, DialogFooter } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter
} from '@/components/ui/alert-dialog';
import { api } from "@/lib/api";

// Utility functions for video duration detection
const getYouTubeId = (url: string): string | null => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};

const getGoogleDriveId = (url: string): string | null => {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const isYouTubeUrl = (url: string): boolean => {
  return url.includes('youtube.com') || url.includes('youtu.be');
};
const toDirectVideoUrl = (url: string): string => {
  if (!url) return url;
  // Keep YouTube URLs as-is (Lesson player supports YouTube)
  if (isYouTubeUrl(url)) return url;
  const id = getGoogleDriveId(url);
  if (id) return `https://drive.google.com/uc?export=download&id=${id}`;
  return url;
};

const isGoogleDriveUrl = (url: string): boolean => {
  return url.includes('drive.google.com') && getGoogleDriveId(url) !== null;
};

const CourseBuilderPage = () => {
  const { id: courseId } = useParams();
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addTitle, setAddTitle] = useState('');
  const [addOrder, setAddOrder] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addLessonOpen, setAddLessonOpen] = useState<string | null>(null); // sectionId or null
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonDescription, setLessonDescription] = useState('');
  const [lessonDuration, setLessonDuration] = useState('');
  const [lessonIsPreview, setLessonIsPreview] = useState(false);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [detectingDuration, setDetectingDuration] = useState(false);
  const [lessonsBySection, setLessonsBySection] = useState({}); // { [sectionId]: Lesson[] }
  const [deleteLessonInfo, setDeleteLessonInfo] = useState<{sectionId: string, lessonId: string} | null>(null);
  const [deleteLessonLoading, setDeleteLessonLoading] = useState(false);
  const [deleteLessonError, setDeleteLessonError] = useState<string | null>(null);
  const [editLessonInfo, setEditLessonInfo] = useState<{sectionId: string, lesson: any} | null>(null);
  const [editLessonTitle, setEditLessonTitle] = useState('');
  const [editLessonVideoUrl, setEditLessonVideoUrl] = useState('');
  const [editLessonDescription, setEditLessonDescription] = useState('');
  const [editLessonDuration, setEditLessonDuration] = useState('');
  const [editLessonIsPreview, setEditLessonIsPreview] = useState(false);
  const [editLessonLoading, setEditLessonLoading] = useState(false);
  const [editLessonError, setEditLessonError] = useState<string | null>(null);
  const [editDetectingDuration, setEditDetectingDuration] = useState(false);
  const [deleteSectionId, setDeleteSectionId] = useState<string | null>(null);
  const [deleteSectionLoading, setDeleteSectionLoading] = useState(false);
  const [deleteSectionError, setDeleteSectionError] = useState<string | null>(null);
  const [editSectionInfo, setEditSectionInfo] = useState<any | null>(null);
  const [editSectionTitle, setEditSectionTitle] = useState('');
  const [editSectionOrder, setEditSectionOrder] = useState('');
  const [editSectionLoading, setEditSectionLoading] = useState(false);
  const [editSectionError, setEditSectionError] = useState<string | null>(null);
  
  // Resource management state
  const [resourcesByLesson, setResourcesByLesson] = useState({}); // { [lessonId]: Resource[] }
  const [addResourceOpen, setAddResourceOpen] = useState<string | null>(null); // lessonId or null
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [resourceType, setResourceType] = useState('pdf');
  const [resourceLoading, setResourceLoading] = useState(false);
  const [resourceError, setResourceError] = useState<string | null>(null);
  
  // Introduction thumbnail banner state
  const [introThumbnailUrl, setIntroThumbnailUrl] = useState('');
  const [introThumbnailLoading, setIntroThumbnailLoading] = useState(false);
  const [course, setCourse] = useState<any>(null);
  const [deleteResourceInfo, setDeleteResourceInfo] = useState<{lessonId: string, resourceId: string} | null>(null);
  const [deleteResourceLoading, setDeleteResourceLoading] = useState(false);
  const [deleteResourceError, setDeleteResourceError] = useState<string | null>(null);
  const [editResourceInfo, setEditResourceInfo] = useState<{lessonId: string, resource: any} | null>(null);
  const [editResourceTitle, setEditResourceTitle] = useState('');
  const [editResourceUrl, setEditResourceUrl] = useState('');
  const [editResourceType, setEditResourceType] = useState('pdf');
  const [editResourceLoading, setEditResourceLoading] = useState(false);
  const [editResourceError, setEditResourceError] = useState<string | null>(null);

  // Course editing state
  const [courseEditForm, setCourseEditForm] = useState({
    title: '',
    shortDescription: '',
    fullDescription: '',
    category: '',
    level: '',
    price: '',
    originalPrice: '',
    thumbnail: '',
    tags: '',
    isPublished: false,
    whatYouWillLearn: [] as string[],
    prerequisites: [] as string[],
    courseIncludes: [] as string[],
  });
  const [newOutcome, setNewOutcome] = useState('');
  const [newRequirement, setNewRequirement] = useState('');
  const [newInclude, setNewInclude] = useState('');
  const [courseEditLoading, setCourseEditLoading] = useState(false);
  const [courseEditError, setCourseEditError] = useState<string | null>(null);
  const [courseEditSuccess, setCourseEditSuccess] = useState(false);
  const [instructors, setInstructors] = useState<any[]>([]);
  const [loadingInstructors, setLoadingInstructors] = useState(false);

  const categories = [
    "Web Development",
    "Data Science", 
    "Digital Marketing",
    "UI/UX Design",
    "Business",
    "Video Editing"
  ];
  const levels = ["Beginner", "Intermediate", "Advanced"];

  // Function to detect video duration automatically
  const detectVideoDuration = async (videoUrl: string): Promise<number> => {
    try {
      if (isYouTubeUrl(videoUrl)) {
        const videoId = getYouTubeId(videoUrl);
        if (!videoId) throw new Error('Invalid YouTube URL');
        
        // For now, we'll use a placeholder approach since YouTube Data API requires a key
        // In production, you would need to set up a YouTube Data API key
        // For now, we'll show a message to enter duration manually
        throw new Error('Please enter duration manually for YouTube videos (YouTube Data API key required for auto-detection)');
      } else if (isGoogleDriveUrl(videoUrl)) {
        // For Google Drive, we'll estimate based on file size or use a default
        // Since we can't get exact duration from Google Drive API easily,
        // we'll prompt user to enter duration manually
        throw new Error('Please enter duration manually for Google Drive videos');
      }
      
      throw new Error('Could not detect video duration');
    } catch (error) {
      console.error('Error detecting video duration:', error);
      throw error;
    }
  };

  // Function to validate Google Drive URL
  const isValidGoogleDriveUrl = (url: string): boolean => {
    const googleDrivePattern = /^https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
    return googleDrivePattern.test(url);
  };

  // Function to update introduction thumbnail banner
  const handleUpdateIntroThumbnail = async () => {
    setIntroThumbnailLoading(true);
    try {
      const token = localStorage.getItem('token');
      let thumbnailUrl = '';
      
      if (introThumbnailUrl) {
        // Validate URL format (any public image URL)
        if (!introThumbnailUrl.startsWith('http')) {
          throw new Error('Please enter a valid public URL for the thumbnail image');
        }
        thumbnailUrl = introThumbnailUrl;
      } else {
        throw new Error('Please enter a public image URL for the thumbnail');
      }
      
      // Update course with new intro thumbnail URL
      const response = await fetch(api.course(courseId), {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ introThumbnailUrl: thumbnailUrl })
      });
      
      const data = await response.json();
      if (response.ok && data.success) {
        // Update local course state immediately
        setCourse(prevCourse => ({
          ...prevCourse,
          introThumbnailUrl: thumbnailUrl
        }));
        // Update the form state to show the new value
        setIntroThumbnailUrl(thumbnailUrl);
        // Show success message
        alert('Introduction thumbnail updated successfully!');
      } else {
        throw new Error(data.message || 'Failed to update introduction thumbnail');
      }
    } catch (error) {
      console.error('Error updating introduction thumbnail:', error);
      alert(error instanceof Error ? error.message : 'Failed to update introduction thumbnail');
    } finally {
      setIntroThumbnailLoading(false);
    }
  };

  // Function to fetch course data
  const fetchCourse = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(api.course(courseId), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        console.log('🔍 Frontend Debug - Fetched course data:', data.data);
        console.log('🔍 Frontend Debug - Thumbnail from backend:', data.data.thumbnail);
        
        setCourse(data.data);
        // Pre-fill form with existing intro thumbnail URL if available
        if (data.data.introThumbnailUrl) {
          setIntroThumbnailUrl(data.data.introThumbnailUrl);
        }
        
        // Pre-fill course edit form with existing data
        setCourseEditForm({
          title: data.data.title || '',
          shortDescription: data.data.shortDescription || '',
          fullDescription: data.data.description || '',
          category: data.data.category || '',
          level: data.data.level || '',
          price: data.data.price ? data.data.price.toString() : '',
          originalPrice: data.data.originalPrice ? data.data.originalPrice.toString() : '',
          thumbnail: data.data.thumbnail || '',
          tags: data.data.tags || '',
          isPublished: data.data.isPublished || false,
          whatYouWillLearn: Array.isArray(data.data.whatYouWillLearn) ? data.data.whatYouWillLearn : [],
          prerequisites: Array.isArray(data.data.prerequisites) ? data.data.prerequisites : [],
          courseIncludes: Array.isArray(data.data.courseIncludes) ? data.data.courseIncludes : [],
        });
        
        console.log('🔍 Frontend Debug - Form updated with thumbnail:', data.data.thumbnail);
      }
    } catch (error) {
      console.error('Error fetching course:', error);
    }
  };

  // Function to fetch instructors
  const fetchInstructors = async () => {
    setLoadingInstructors(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(api.instructors, {
        headers: {
          Authorization: token ? `Bearer ${token}` : ""
        }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setInstructors(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch instructors:", err);
    } finally {
      setLoadingInstructors(false);
    }
  };

  // Function to update course information
  const handleUpdateCourseInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setCourseEditLoading(true);
    setCourseEditError(null);
    setCourseEditSuccess(false);
    
    try {
      const token = localStorage.getItem('token');
      const payload = {
        title: courseEditForm.title,
        shortDescription: courseEditForm.shortDescription,
        description: courseEditForm.fullDescription,
        category: courseEditForm.category,
        level: courseEditForm.level,
        price: Number(courseEditForm.price),
        originalPrice: courseEditForm.originalPrice ? Number(courseEditForm.originalPrice) : null,
        thumbnail: courseEditForm.thumbnail,
        tags: courseEditForm.tags,
        isPublished: !!courseEditForm.isPublished,
        instructorId: course.instructorId, // Keep existing instructor
        prerequisites: courseEditForm.prerequisites || [],
        whatYouWillLearn: courseEditForm.whatYouWillLearn || [],
        courseIncludes: courseEditForm.courseIncludes || [],
        previewVideoUrl: course.previewVideoUrl
      };

      const response = await fetch(api.course(courseId), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      console.log('🔍 Frontend Debug - Update response:', data);
      
      if (response.ok && data.success) {
        setCourseEditSuccess(true);
        
        console.log('🔍 Frontend Debug - Updating local state with:', {
          thumbnail: courseEditForm.thumbnail,
          title: courseEditForm.title
        });
        
        // Update local course state with the new data instead of refetching
        setCourse(prevCourse => ({
          ...prevCourse,
          title: courseEditForm.title,
          shortDescription: courseEditForm.shortDescription,
          description: courseEditForm.fullDescription,
          category: courseEditForm.category,
          level: courseEditForm.level,
          price: Number(courseEditForm.price),
          originalPrice: courseEditForm.originalPrice ? Number(courseEditForm.originalPrice) : null,
          thumbnail: courseEditForm.thumbnail,
          tags: courseEditForm.tags,
          isPublished: !!courseEditForm.isPublished,
          whatYouWillLearn: courseEditForm.whatYouWillLearn,
          prerequisites: courseEditForm.prerequisites,
          courseIncludes: courseEditForm.courseIncludes,
        }));
        
        // Reset success message after 3 seconds
        setTimeout(() => setCourseEditSuccess(false), 3000);
      } else {
        setCourseEditError(data.message || "Failed to update course");
      }
    } catch (err) {
      setCourseEditError("Failed to update course");
    } finally {
      setCourseEditLoading(false);
    }
  };

  const fetchSections = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(api.courseSections(courseId), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSections(data.data);
      } else {
        setError(data.message || 'Failed to load sections');
      }
    } catch (err) {
      setError('Failed to load sections');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) {
      fetchSections();
      fetchCourse();
      fetchInstructors(); // Fetch instructors when the component mounts
    }
    // eslint-disable-next-line
  }, [courseId]);

  // Fetch lessons for all sections after fetching sections
  useEffect(() => {
    if (!sections.length) return;
    const fetchLessons = async () => {
      const token = localStorage.getItem('token');
      const newLessonsBySection = {};
      for (const section of sections) {
        try {
          const response = await fetch(api.courseLessons(courseId, section.id), {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await response.json();
          if (response.ok && data.success) {
            newLessonsBySection[section.id] = data.data;
          } else {
            newLessonsBySection[section.id] = [];
          }
        } catch {
          newLessonsBySection[section.id] = [];
        }
      }
      setLessonsBySection(newLessonsBySection);
    };
    fetchLessons();
  }, [sections, courseId]);

  // Fetch resources for all lessons after fetching lessons
  useEffect(() => {
    if (!Object.keys(lessonsBySection).length) return;
    const fetchResources = async () => {
      const token = localStorage.getItem('token');
      const newResourcesByLesson = {};
      for (const sectionId in lessonsBySection) {
        const lessons = lessonsBySection[sectionId];
        for (const lesson of lessons) {
          try {
            const response = await fetch(api.lessonResources(lesson.id), {
              headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (response.ok) {
              newResourcesByLesson[lesson.id] = data;
            } else {
              newResourcesByLesson[lesson.id] = [];
            }
          } catch {
            newResourcesByLesson[lesson.id] = [];
          }
        }
      }
      setResourcesByLesson(newResourcesByLesson);
    };
    fetchResources();
  }, [lessonsBySection]);

  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(api.courseSections(courseId), {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ title: addTitle })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setAddOpen(false);
        setAddTitle('');
        setAddOrder('');
        fetchSections();
      } else {
        setAddError(data.message || 'Failed to add section');
      }
    } catch (err) {
      setAddError('Failed to add section');
    } finally {
      setAddLoading(false);
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addLessonOpen) return;
    setLessonLoading(true);
    setLessonError(null);
    try {
      const token = localStorage.getItem('token');
      const normalizedUrl = toDirectVideoUrl(lessonVideoUrl);
      const response = await fetch(api.courseLessons(courseId, addLessonOpen), {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          title: lessonTitle,
          description: lessonDescription,
          videoUrl: normalizedUrl,
          duration: lessonDuration ? parseInt(lessonDuration) : 0
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setAddLessonOpen(null);
        setLessonTitle('');
        setLessonVideoUrl('');
        setLessonDescription('');
        setLessonDuration('');
        setLessonIsPreview(false);
        fetchSections();
      } else {
        setLessonError(data.message || 'Failed to add lesson');
      }
    } catch (err) {
      setLessonError('Failed to add lesson');
    } finally {
      setLessonLoading(false);
    }
  };

  const handleDeleteLesson = async () => {
    if (!deleteLessonInfo) return;
    setDeleteLessonLoading(true);
    setDeleteLessonError(null);
    try {
      const token = localStorage.getItem('token');
      const { sectionId, lessonId } = deleteLessonInfo;
      const response = await fetch(api.courseLesson(courseId, sectionId, lessonId), {
        method: 'DELETE',
        headers: {
          'Authorization': token ? `Bearer ${token}` : undefined,
        },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setDeleteLessonInfo(null);
        // Refresh lessons for the section
        const response2 = await fetch(api.courseLessons(courseId, sectionId), {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data2 = await response2.json();
        setLessonsBySection(prev => ({ ...prev, [sectionId]: data2.data }));
      } else {
        setDeleteLessonError(data.message || 'Failed to delete lesson');
      }
    } catch (err) {
      setDeleteLessonError('Failed to delete lesson');
    } finally {
      setDeleteLessonLoading(false);
    }
  };

  const openEditLesson = (sectionId: string, lesson: any) => {
    setEditLessonInfo({ sectionId, lesson });
    setEditLessonTitle(lesson.title || '');
    setEditLessonVideoUrl(lesson.videoUrl || '');
    setEditLessonDescription(lesson.description || '');
    setEditLessonDuration(lesson.duration ? lesson.duration.toString() : '');
    setEditLessonIsPreview(!!lesson.isPreview);
    setEditLessonError(null);
  };
  const handleEditLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLessonInfo) return;
    setEditLessonLoading(true);
    setEditLessonError(null);
    try {
      const token = localStorage.getItem('token');
      const { sectionId, lesson } = editLessonInfo;
      const normalizedUrl = toDirectVideoUrl(editLessonVideoUrl);
      const response = await fetch(api.courseLesson(courseId, sectionId, lesson.id), {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          title: editLessonTitle,
          description: editLessonDescription,
          videoUrl: normalizedUrl,
          duration: parseInt(editLessonDuration),
          isPreview: editLessonIsPreview,
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setEditLessonInfo(null);
        // Refresh lessons for the section
        const response2 = await fetch(api.courseLessons(courseId, sectionId), {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data2 = await response2.json();
        setLessonsBySection(prev => ({ ...prev, [sectionId]: data2.data }));
      } else {
        setEditLessonError(data.message || 'Failed to update lesson');
      }
    } catch (err) {
      setEditLessonError('Failed to update lesson');
    } finally {
      setEditLessonLoading(false);
    }
  };

  const handleDeleteSection = async () => {
    if (!deleteSectionId) return;
    setDeleteSectionLoading(true);
    setDeleteSectionError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(api.courseSections(courseId) + `/${deleteSectionId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setDeleteSectionId(null);
        fetchSections();
      } else {
        setDeleteSectionError(data.message || 'Failed to delete section');
      }
    } catch (err) {
      setDeleteSectionError('Failed to delete section');
    } finally {
      setDeleteSectionLoading(false);
    }
  };

  const openEditSection = (section: any) => {
    setEditSectionInfo(section);
    setEditSectionTitle(section.title || '');
    setEditSectionOrder(section.order ? section.order.toString() : '');
    setEditSectionError(null);
  };
  const handleEditSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSectionInfo) return;
    setEditSectionLoading(true);
    setEditSectionError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(api.courseSections(courseId) + `/${editSectionInfo.id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ title: editSectionInfo.title })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setEditSectionInfo(null);
        fetchSections();
      } else {
        setEditSectionError(data.message || 'Failed to update section');
      }
    } catch (err) {
      setEditSectionError('Failed to update section');
    } finally {
      setEditSectionLoading(false);
    }
  };

  // Resource management functions
  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addResourceOpen) return;
    setResourceLoading(true);
    setResourceError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(api.resources, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : undefined,
        },
        body: JSON.stringify({
          title: resourceTitle,
          url: resourceUrl,
          type: resourceType,
          lessonId: addResourceOpen
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setAddResourceOpen(null);
        setResourceTitle('');
        setResourceUrl('');
        setResourceType('pdf');
        // Refresh resources for this lesson
        const response2 = await fetch(api.lessonResources(addResourceOpen), {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data2 = await response2.json();
        setResourcesByLesson(prev => ({ ...prev, [addResourceOpen]: data2 }));
      } else {
        setResourceError(data.error || 'Failed to add resource');
      }
    } catch (err) {
      setResourceError('Failed to add resource');
    } finally {
      setResourceLoading(false);
    }
  };

  const handleDeleteResource = async () => {
    if (!deleteResourceInfo) return;
    setDeleteResourceLoading(true);
    setDeleteResourceError(null);
    try {
      const token = localStorage.getItem('token');
      const { lessonId, resourceId } = deleteResourceInfo;
      const response = await fetch(api.resource(resourceId), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setDeleteResourceInfo(null);
        // Refresh resources for this lesson
        const response2 = await fetch(api.lessonResources(lessonId), {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data2 = await response2.json();
        setResourcesByLesson(prev => ({ ...prev, [lessonId]: data2 }));
      } else {
        setDeleteResourceError(data.error || 'Failed to delete resource');
      }
    } catch (err) {
      setDeleteResourceError('Failed to delete resource');
    } finally {
      setDeleteResourceLoading(false);
    }
  };

  const openEditResource = (lessonId: string, resource: any) => {
    setEditResourceInfo({ lessonId, resource });
    setEditResourceTitle(resource.title);
    setEditResourceUrl(resource.url);
    setEditResourceType(resource.type);
  };

  const handleEditResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editResourceInfo) return;
    setEditResourceLoading(true);
    setEditResourceError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(api.resource(editResourceInfo.resource.id), {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          title: editResourceInfo.resource.title,
          description: editResourceInfo.resource.description,
          type: editResourceInfo.resource.type,
          url: editResourceInfo.resource.url
        })
      });
      const data = await response.json();
      if (response.ok) {
        setEditResourceInfo(null);
        setEditResourceTitle('');
        setEditResourceUrl('');
        setEditResourceType('pdf');
        // Refresh resources for this lesson
        const response2 = await fetch(api.lessonResources(editResourceInfo.lessonId), {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data2 = await response2.json();
        setResourcesByLesson(prev => ({ ...prev, [editResourceInfo.lessonId]: data2 }));
      } else {
        setEditResourceError(data.error || 'Failed to update resource');
      }
    } catch (err) {
      setEditResourceError('Failed to update resource');
    } finally {
      setEditResourceLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Course Builder</h1>
      <Tabs defaultValue="course-info" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="course-info">Course Information</TabsTrigger>
          <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
          <TabsTrigger value="quizzes">Quizzes</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
        </TabsList>
        <TabsContent value="course-info">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Edit Course Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateCourseInfo} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title *</label>
                  <Input
                    value={courseEditForm.title}
                    onChange={e => setCourseEditForm(f => ({ ...f, title: e.target.value }))}
                    required
                    placeholder="Course title"
                  />
                </div>
                {/* What You'll Learn */}
                <div>
                  <label className="block text-sm font-medium mb-1">What You'll Learn</label>
                  <div className="flex gap-2 mb-2">
                    <Input
                      value={newOutcome}
                      onChange={e => setNewOutcome(e.target.value)}
                      placeholder="Add a learning outcome"
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newOutcome.trim()) {
                            setCourseEditForm(f => ({ ...f, whatYouWillLearn: [...f.whatYouWillLearn, newOutcome.trim()] }));
                            setNewOutcome("");
                          }
                        }
                      }}
                    />
                    <Button type="button" onClick={() => {
                      if (newOutcome.trim()) {
                        setCourseEditForm(f => ({ ...f, whatYouWillLearn: [...f.whatYouWillLearn, newOutcome.trim()] }));
                        setNewOutcome("");
                      }
                    }}>Add</Button>
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    {courseEditForm.whatYouWillLearn.map((item, idx) => (
                      <li key={idx} className="flex items-center justify-between">
                        <span>{item}</span>
                        <Button type="button" size="sm" variant="ghost" onClick={() => setCourseEditForm(f => ({ ...f, whatYouWillLearn: f.whatYouWillLearn.filter((_, i) => i !== idx) }))}>Remove</Button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Requirements */}
                <div>
                  <label className="block text-sm font-medium mb-1">Requirements</label>
                  <div className="flex gap-2 mb-2">
                    <Input
                      value={newRequirement}
                      onChange={e => setNewRequirement(e.target.value)}
                      placeholder="Add a requirement"
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newRequirement.trim()) {
                            setCourseEditForm(f => ({ ...f, prerequisites: [...f.prerequisites, newRequirement.trim()] }));
                            setNewRequirement("");
                          }
                        }
                      }}
                    />
                    <Button type="button" onClick={() => {
                      if (newRequirement.trim()) {
                        setCourseEditForm(f => ({ ...f, prerequisites: [...f.prerequisites, newRequirement.trim()] }));
                        setNewRequirement("");
                      }
                    }}>Add</Button>
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    {courseEditForm.prerequisites.map((item, idx) => (
                      <li key={idx} className="flex items-center justify-between">
                        <span>{item}</span>
                        <Button type="button" size="sm" variant="ghost" onClick={() => setCourseEditForm(f => ({ ...f, prerequisites: f.prerequisites.filter((_, i) => i !== idx) }))}>Remove</Button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* This Course Includes */}
                <div>
                  <label className="block text-sm font-medium mb-1">This Course Includes</label>
                  <div className="flex gap-2 mb-2">
                    <Input
                      value={newInclude}
                      onChange={e => setNewInclude(e.target.value)}
                      placeholder="Add a course feature (e.g. Certificate, Lifetime Access)"
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newInclude.trim()) {
                            setCourseEditForm(f => ({ ...f, courseIncludes: [...f.courseIncludes, newInclude.trim()] }));
                            setNewInclude("");
                          }
                        }
                      }}
                    />
                    <Button type="button" onClick={() => {
                      if (newInclude.trim()) {
                        setCourseEditForm(f => ({ ...f, courseIncludes: [...f.courseIncludes, newInclude.trim()] }));
                        setNewInclude("");
                      }
                    }}>Add</Button>
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    {courseEditForm.courseIncludes.map((item, idx) => (
                      <li key={idx} className="flex items-center justify-between">
                        <span>{item}</span>
                        <Button type="button" size="sm" variant="ghost" onClick={() => setCourseEditForm(f => ({ ...f, courseIncludes: f.courseIncludes.filter((_, i) => i !== idx) }))}>Remove</Button>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Short Description *</label>
                  <Input
                    value={courseEditForm.shortDescription}
                    onChange={e => setCourseEditForm(f => ({ ...f, shortDescription: e.target.value }))}
                    required
                    placeholder="Brief summary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Full Description *</label>
                  <textarea
                    className="w-full border rounded p-2 min-h-[80px]"
                    value={courseEditForm.fullDescription}
                    onChange={e => setCourseEditForm(f => ({ ...f, fullDescription: e.target.value }))}
                    required
                    placeholder="Detailed course description"
                  />
                </div>
                <div className="flex space-x-2">
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">Category *</label>
                    <select
                      className="w-full border rounded p-2"
                      value={courseEditForm.category}
                      onChange={e => setCourseEditForm(f => ({ ...f, category: e.target.value }))}
                      required
                    >
                      <option value="">Select category</option>
                      {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">Level *</label>
                    <select
                      className="w-full border rounded p-2"
                      value={courseEditForm.level}
                      onChange={e => setCourseEditForm(f => ({ ...f, level: e.target.value }))}
                      required
                    >
                      <option value="">Select level</option>
                      {levels.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">Price *</label>
                    <Input
                      type="number"
                      value={courseEditForm.price}
                      onChange={e => setCourseEditForm(f => ({ ...f, price: e.target.value }))}
                      required
                      placeholder="e.g. 99.99"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">Original Price</label>
                    <Input
                      type="number"
                      value={courseEditForm.originalPrice}
                      onChange={e => setCourseEditForm(f => ({ ...f, originalPrice: e.target.value }))}
                      placeholder="e.g. 149.99"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Thumbnail Image URL *</label>
                  <Input
                    type="url"
                    value={courseEditForm.thumbnail}
                    onChange={e => setCourseEditForm(f => ({ ...f, thumbnail: e.target.value }))}
                    required
                    placeholder="https://your-image-url.com/image.jpg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tags</label>
                  <Input
                    value={courseEditForm.tags}
                    onChange={e => setCourseEditForm(f => ({ ...f, tags: e.target.value }))}
                    placeholder="Comma separated tags"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isPublished"
                    checked={courseEditForm.isPublished}
                    onChange={e => setCourseEditForm(f => ({ ...f, isPublished: e.target.checked }))}
                  />
                  <label htmlFor="isPublished" className="text-sm">Publish immediately</label>
                </div>
                {courseEditError && <div className="text-red-500 text-sm">{courseEditError}</div>}
                {courseEditSuccess && <div className="text-green-600 text-sm">Course updated successfully!</div>}
                <Button type="submit" disabled={courseEditLoading} className="w-full">
                  {courseEditLoading ? "Updating..." : "Update Course Information"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="curriculum">
          {/* Course Information Section */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Course Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold mb-4">{course?.title || 'Course Title'}</h3>
                  <p className="text-muted-foreground mb-4">{course?.description || 'No description available'}</p>
                  
                  {/* Introduction Thumbnail Banner Section */}
                  <div className="space-y-3">
                    <label className="block text-sm font-medium">Introduction Thumbnail Banner</label>
                    
                    <div className="mt-3">
                      <Input
                        placeholder="https://example.com/image.jpg"
                        value={introThumbnailUrl}
                        onChange={(e) => {
                          setIntroThumbnailUrl(e.target.value);
                        }}
                        className={`w-full ${
                          introThumbnailUrl && introThumbnailUrl.startsWith('http') 
                            ? 'border-green-500 focus:border-green-500' 
                            : introThumbnailUrl && !introThumbnailUrl.startsWith('http')
                            ? 'border-red-500 focus:border-red-500'
                            : ''
                        }`}
                      />
                      {introThumbnailUrl && !introThumbnailUrl.startsWith('http') && (
                        <p className="text-xs text-red-500 mt-1">
                          ⚠️ Please enter a valid public image URL
                        </p>
                      )}
                      {introThumbnailUrl && introThumbnailUrl.startsWith('http') && (
                        <div className="text-xs text-green-600 mt-1">
                          <div>✅ Valid image URL detected</div>
                          <div className="text-muted-foreground mt-1">
                            This will be used as the course introduction banner
                          </div>
                        </div>
                      )}
                      {!introThumbnailUrl && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Enter any public image URL (JPG, PNG, WebP, etc.)
                        </p>
                      )}
                    </div>
                    
                    <Button 
                      onClick={handleUpdateIntroThumbnail}
                      disabled={!introThumbnailUrl}
                      className="w-full"
                    >
                      {introThumbnailLoading ? 'Updating...' : 'Update Introduction Thumbnail'}
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Course Stats</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Sections:</span>
                        <span className="font-medium">{sections.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Lessons:</span>
                        <span className="font-medium">{Object.values(lessonsBySection).flat().length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Resources:</span>
                        <span className="font-medium">{Object.values(resourcesByLesson).flat().length}</span>
                      </div>
                    </div>
                  </div>
                  
                  {course?.introThumbnailUrl && (
                    <div>
                      <h4 className="font-medium mb-2">Current Introduction Thumbnail</h4>
                      <div className="text-sm text-muted-foreground">
                        Public Image URL
                      </div>
                      <div className="mt-2">
                        <img 
                          src={course.introThumbnailUrl} 
                          alt="Introduction Thumbnail" 
                          className="w-full h-24 object-cover rounded-lg border"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Sections & Lessons</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div>Loading sections...</div>
              ) : error ? (
                <div className="text-red-500">{error}</div>
              ) : sections.length === 0 ? (
                <div className="text-muted-foreground mb-4">No sections yet.</div>
              ) : (
                sections.map(section => (
                  <div key={section.id} className="mb-6 border-b pb-4">
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-xl font-semibold">{section.title}</h2>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEditSection(section)}>Edit Section</Button>
                        <Button size="sm" variant="destructive" onClick={() => setDeleteSectionId(section.id)}>Delete</Button>
                      </div>
                    </div>
                    {/* Lessons for this section */}
                    {lessonsBySection[section.id] && lessonsBySection[section.id].length > 0 ? (
                      <ul className="ml-4 mb-2">
                        {lessonsBySection[section.id].map(lesson => (
                          <li key={lesson.id} className="flex items-center justify-between py-1">
                            <span>{typeof lesson.title === 'string' ? lesson.title : '[Untitled]'} <span className="text-xs text-muted-foreground">({typeof lesson.videoUrl === 'string' && lesson.videoUrl ? 'video' : 'text'})</span></span>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => openEditLesson(section.id, lesson)}>Edit Lesson</Button>
                              <Button size="sm" variant="destructive" onClick={() => setDeleteLessonInfo({sectionId: section.id, lessonId: lesson.id})}>Delete</Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="ml-4 text-muted-foreground text-sm mb-2">No lessons yet.</div>
                    )}
                    <Button size="sm" className="mt-2" onClick={() => setAddLessonOpen(section.id)}>+ Add Lesson</Button>
                  </div>
                ))
              )}
              <Button variant="secondary" className="mt-2" onClick={() => setAddOpen(true)}>+ Add Section</Button>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="quizzes">
          <Card>
            <CardHeader>
              <CardTitle>Quizzes</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Quiz management coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="resources">
          <Card>
            <CardHeader>
              <CardTitle>Resources</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div>Loading sections...</div>
              ) : error ? (
                <div className="text-red-500">{error}</div>
              ) : sections.length === 0 ? (
                <div className="text-muted-foreground mb-4">No sections yet. Add sections first to manage resources.</div>
              ) : (
                sections.map(section => (
                  <div key={section.id} className="mb-6 border-b pb-4">
                    <h2 className="text-xl font-semibold mb-3">{section.title}</h2>
                    {lessonsBySection[section.id] && lessonsBySection[section.id].length > 0 ? (
                      <div className="ml-4">
                        {lessonsBySection[section.id].map(lesson => (
                          <div key={lesson.id} className="mb-4 p-3 border rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <h3 className="font-medium">{lesson.title}</h3>
                              <Button size="sm" onClick={() => setAddResourceOpen(lesson.id)}>+ Add Resource</Button>
                            </div>
                            {/* Resources for this lesson */}
                            {resourcesByLesson[lesson.id] && resourcesByLesson[lesson.id].length > 0 ? (
                              <ul className="ml-4">
                                {resourcesByLesson[lesson.id].map(resource => (
                                  <li key={resource.id} className="flex items-center justify-between py-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">{resource.type}</span>
                                      <span>{resource.title}</span>
                                      <a href={resource.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs">View</a>
                                    </div>
                                    <div className="flex gap-2">
                                      <Button size="sm" variant="outline" onClick={() => openEditResource(lesson.id, resource)}>Edit</Button>
                                      <Button size="sm" variant="destructive" onClick={() => setDeleteResourceInfo({lessonId: lesson.id, resourceId: resource.id})}>Delete</Button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <div className="ml-4 text-muted-foreground text-sm">No resources yet.</div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="ml-4 text-muted-foreground text-sm mb-2">No lessons yet. Add lessons first to manage resources.</div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogH>
            <DialogT>Add Section</DialogT>
          </DialogH>
          <form onSubmit={handleAddSection} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <Input
                value={addTitle}
                onChange={e => setAddTitle(e.target.value)}
                required
                placeholder="Section title"
                disabled={addLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Order</label>
              <Input
                type="number"
                value={addOrder}
                onChange={e => setAddOrder(e.target.value)}
                placeholder={`e.g. ${sections.length + 1}`}
                min={1}
                disabled={addLoading}
              />
            </div>
            {addError && <div className="text-red-500 text-sm">{addError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)} disabled={addLoading}>Cancel</Button>
              <Button type="submit" disabled={addLoading || !addTitle}>{addLoading ? 'Adding...' : 'Add Section'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={!!addLessonOpen} onOpenChange={open => setAddLessonOpen(open ? addLessonOpen : null)}>
        <DialogContent>
          <DialogH>
            <DialogT>Add Lesson</DialogT>
          </DialogH>
          <form className="space-y-4" onSubmit={handleAddLesson}>
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <Input
                value={lessonTitle}
                onChange={e => setLessonTitle(e.target.value)}
                required
                placeholder="Lesson title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Video Source *</label>
              <div className="space-y-3">
                {/* File Upload Option */}
                <div className="border-2 border-dashed border-primary/20 rounded-lg p-4 hover:border-primary/40 transition-colors">
                  <input
                    type="file"
                    id="videoFile"
                    accept="video/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setLessonVideoUrl(`file://${file.name}`);
                        setLessonTitle(file.name.replace(/\.[^/.]+$/, ""));
                      }
                    }}
                    className="hidden"
                  />
                  <label htmlFor="videoFile" className="cursor-pointer block text-center">
                    <div className="text-primary hover:text-primary/80">
                      <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <span className="font-medium">Click to upload video file</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      MP4, MOV, AVI up to 500MB
                    </p>
                  </label>
                </div>
                
                {/* OR Divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                  </div>
                </div>
                
                {/* URL Input Option */}
                <div>
                  <Input
                    value={lessonVideoUrl}
                    onChange={async (e) => {
                      const url = e.target.value;
                      setLessonVideoUrl(url);
                      
                      if (url && (isYouTubeUrl(url) || isGoogleDriveUrl(url))) {
                        setDetectingDuration(true);
                        try {
                          const duration = await detectVideoDuration(url);
                          setLessonDuration(duration.toString());
                        } catch (error) {
                          console.log('Could not auto-detect duration:', error);
                        } finally {
                          setDetectingDuration(false);
                        }
                      }
                    }}
                    placeholder="YouTube or Google Drive URL"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    💡 For Google Drive: Right-click video → Get link → Share with "Anyone with the link can view"
                    {detectingDuration && <span className="text-blue-500"> 🔍 Detecting video duration...</span>}
                    {!detectingDuration && (isYouTubeUrl(lessonVideoUrl) || isGoogleDriveUrl(lessonVideoUrl)) && (
                      <span className="text-orange-500"> ⚠️ Please enter duration manually (auto-detection requires API setup)</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description *</label>
              <Input
                value={lessonDescription}
                onChange={e => setLessonDescription(e.target.value)}
                required
                placeholder="Lesson description"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Duration (minutes) * 
                {detectingDuration && <span className="text-blue-500 text-xs ml-2">🔍 Auto-detecting...</span>}
              </label>
              <Input
                type="number"
                value={lessonDuration}
                onChange={e => setLessonDuration(e.target.value)}
                required
                placeholder={detectingDuration ? "Detecting..." : "e.g. 10"}
                min={1}
                disabled={detectingDuration}
              />
              {lessonDuration && !detectingDuration && (
                <p className="text-xs text-green-600 mt-1">
                  ✅ Duration set: {lessonDuration} minutes
                </p>
              )}
              {!lessonDuration && !detectingDuration && (isYouTubeUrl(lessonVideoUrl) || isGoogleDriveUrl(lessonVideoUrl)) && (
                <p className="text-xs text-orange-500 mt-1">
                  ⚠️ Please enter the video duration manually
                </p>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="isPreview"
                checked={lessonIsPreview}
                onChange={e => setLessonIsPreview(e.target.checked)}
              />
              <label htmlFor="isPreview" className="text-sm">Is Preview</label>
            </div>
            {lessonError && <div className="text-red-500 text-sm">{lessonError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddLessonOpen(null)} disabled={lessonLoading}>Cancel</Button>
              <Button type="submit" disabled={lessonLoading || !lessonTitle || !lessonVideoUrl || !lessonDescription || !lessonDuration}>{lessonLoading ? 'Adding...' : 'Add Lesson'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={!!editLessonInfo} onOpenChange={open => !open && setEditLessonInfo(null)}>
        <DialogContent>
          <DialogH>
            <DialogT>Edit Lesson</DialogT>
          </DialogH>
          <form className="space-y-4" onSubmit={handleEditLesson}>
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <Input
                value={editLessonTitle}
                onChange={e => setEditLessonTitle(e.target.value)}
                required
                placeholder="Lesson title"
                disabled={editLessonLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Video Source *</label>
              <div className="space-y-3">
                {/* File Upload Option */}
                <div className="border-2 border-dashed border-primary/20 rounded-lg p-4 hover:border-primary/40 transition-colors">
                  <input
                    type="file"
                    id="editVideoFile"
                    accept="video/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setEditLessonVideoUrl(`file://${file.name}`);
                        setEditLessonTitle(file.name.replace(/\.[^/.]+$/, ""));
                      }
                    }}
                    className="hidden"
                    disabled={editLessonLoading}
                  />
                  <label htmlFor="editVideoFile" className={`cursor-pointer block text-center ${editLessonLoading ? 'opacity-50' : ''}`}>
                    <div className="text-primary hover:text-primary/80">
                      <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <span className="font-medium">Click to upload video file</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      MP4, MOV, AVI up to 500MB
                    </p>
                  </label>
                </div>
                
                {/* OR Divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                  </div>
                </div>
                
                {/* URL Input Option */}
                <div>
                  <Input
                    value={editLessonVideoUrl}
                    onChange={async (e) => {
                      const url = e.target.value;
                      setEditLessonVideoUrl(url);
                      
                      if (url && (isYouTubeUrl(url) || isGoogleDriveUrl(url))) {
                        setEditDetectingDuration(true);
                        try {
                          const duration = await detectVideoDuration(url);
                          setEditLessonDuration(duration.toString());
                        } catch (error) {
                          console.log('Could not auto-detect duration:', error);
                        } finally {
                          setEditDetectingDuration(false);
                        }
                      }
                    }}
                    placeholder="YouTube or Google Drive URL"
                    disabled={editLessonLoading}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    💡 For Google Drive: Right-click video → Get link → Share with "Anyone with the link can view"
                    {editDetectingDuration && <span className="text-blue-500"> 🔍 Detecting video duration...</span>}
                    {!editDetectingDuration && (isYouTubeUrl(editLessonVideoUrl) || isGoogleDriveUrl(editLessonVideoUrl)) && (
                      <span className="text-orange-500"> ⚠️ Please enter duration manually (auto-detection requires API setup)</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description *</label>
              <Input
                value={editLessonDescription}
                onChange={e => setEditLessonDescription(e.target.value)}
                required
                placeholder="Lesson description"
                disabled={editLessonLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Duration (minutes) * 
                {editDetectingDuration && <span className="text-blue-500 text-xs ml-2">🔍 Auto-detecting...</span>}
              </label>
              <Input
                type="number"
                value={editLessonDuration}
                onChange={e => setEditLessonDuration(e.target.value)}
                required
                placeholder={editDetectingDuration ? "Detecting..." : "e.g. 10"}
                min={1}
                disabled={editLessonLoading || editDetectingDuration}
              />
              {editLessonDuration && !editDetectingDuration && (
                <p className="text-xs text-green-600 mt-1">
                  ✅ Duration set: {editLessonDuration} minutes
                </p>
              )}
              {!editLessonDuration && !editDetectingDuration && (isYouTubeUrl(editLessonVideoUrl) || isGoogleDriveUrl(editLessonVideoUrl)) && (
                <p className="text-xs text-orange-500 mt-1">
                  ⚠️ Please enter duration manually
                </p>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="editIsPreview"
                checked={editLessonIsPreview}
                onChange={e => setEditLessonIsPreview(e.target.checked)}
                disabled={editLessonLoading}
              />
              <label htmlFor="editIsPreview" className="text-sm">Is Preview</label>
            </div>
            {editLessonError && <div className="text-red-500 text-sm">{editLessonError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditLessonInfo(null)} disabled={editLessonLoading}>Cancel</Button>
              <Button type="submit" disabled={editLessonLoading || !editLessonTitle || !editLessonVideoUrl || !editLessonDescription || !editLessonDuration}>{editLessonLoading ? 'Saving...' : 'Save Changes'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={!!editSectionInfo} onOpenChange={open => !open && setEditSectionInfo(null)}>
        <DialogContent>
          <DialogH>
            <DialogT>Edit Section</DialogT>
          </DialogH>
          <form className="space-y-4" onSubmit={handleEditSection}>
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <Input
                value={editSectionTitle}
                onChange={e => setEditSectionTitle(e.target.value)}
                required
                placeholder="Section title"
                disabled={editSectionLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Order</label>
              <Input
                type="number"
                value={editSectionOrder}
                onChange={e => setEditSectionOrder(e.target.value)}
                placeholder={`e.g. ${editSectionInfo ? editSectionInfo.order : ''}`}
                min={1}
                disabled={editSectionLoading}
              />
            </div>
            {editSectionError && <div className="text-red-500 text-sm">{editSectionError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditSectionInfo(null)} disabled={editSectionLoading}>Cancel</Button>
              <Button type="submit" disabled={editSectionLoading || !editSectionTitle}>{editSectionLoading ? 'Saving...' : 'Save Changes'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={!!deleteLessonInfo} onOpenChange={open => !open && setDeleteLessonInfo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lesson</AlertDialogTitle>
          </AlertDialogHeader>
          <div>Are you sure you want to delete this lesson? This action cannot be undone.</div>
          {deleteLessonError && <div className="text-red-500 text-sm">{deleteLessonError}</div>}
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setDeleteLessonInfo(null)} disabled={deleteLessonLoading}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteLesson} disabled={deleteLessonLoading}>{deleteLessonLoading ? 'Deleting...' : 'Delete'}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      <AlertDialog open={!!deleteSectionId} onOpenChange={open => !open && setDeleteSectionId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Section</AlertDialogTitle>
          </AlertDialogHeader>
          <div>Are you sure you want to delete this section? All lessons in this section will also be deleted. This action cannot be undone.</div>
          {deleteSectionError && <div className="text-red-500 text-sm">{deleteSectionError}</div>}
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setDeleteSectionId(null)} disabled={deleteSectionLoading}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteSection} disabled={deleteSectionLoading}>{deleteSectionLoading ? 'Deleting...' : 'Delete'}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Resource Management Dialogs */}
      <Dialog open={!!addResourceOpen} onOpenChange={open => setAddResourceOpen(open ? addResourceOpen : null)}>
        <DialogContent>
          <DialogH>
            <DialogT>Add Resource</DialogT>
          </DialogH>
          <form className="space-y-4" onSubmit={handleAddResource}>
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <Input
                value={resourceTitle}
                onChange={e => setResourceTitle(e.target.value)}
                required
                placeholder="Resource title"
                disabled={resourceLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">URL *</label>
              <Input
                value={resourceUrl}
                onChange={e => setResourceUrl(e.target.value)}
                required
                placeholder="https://..."
                disabled={resourceLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Type *</label>
              <select
                value={resourceType}
                onChange={e => setResourceType(e.target.value)}
                className="w-full p-2 border rounded-md"
                disabled={resourceLoading}
              >
                <option value="pdf">PDF</option>
                <option value="video">Video</option>
                <option value="link">Link</option>
                <option value="document">Document</option>
                <option value="other">Other</option>
              </select>
            </div>
            {resourceError && <div className="text-red-500 text-sm">{resourceError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddResourceOpen(null)} disabled={resourceLoading}>Cancel</Button>
              <Button type="submit" disabled={resourceLoading || !resourceTitle || !resourceUrl}>{resourceLoading ? 'Adding...' : 'Add Resource'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={!!editResourceInfo} onOpenChange={open => !open && setEditResourceInfo(null)}>
        <DialogContent>
          <DialogH>
            <DialogT>Edit Resource</DialogT>
          </DialogH>
          <form className="space-y-4" onSubmit={handleEditResource}>
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <Input
                value={editResourceTitle}
                onChange={e => setEditResourceTitle(e.target.value)}
                required
                placeholder="Resource title"
                disabled={editResourceLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">URL *</label>
              <Input
                value={editResourceUrl}
                onChange={e => setEditResourceUrl(e.target.value)}
                required
                placeholder="https://..."
                disabled={editResourceLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Type *</label>
              <select
                value={editResourceType}
                onChange={e => setEditResourceType(e.target.value)}
                className="w-full p-2 border rounded-md"
                disabled={editResourceLoading}
              >
                <option value="pdf">PDF</option>
                <option value="video">Video</option>
                <option value="link">Link</option>
                <option value="document">Document</option>
                <option value="other">Other</option>
              </select>
            </div>
            {editResourceError && <div className="text-red-500 text-sm">{editResourceError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditResourceInfo(null)} disabled={editResourceLoading}>Cancel</Button>
              <Button type="submit" disabled={editResourceLoading || !editResourceTitle || !editResourceUrl}>{editResourceLoading ? 'Saving...' : 'Save Changes'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={!!deleteResourceInfo} onOpenChange={open => !open && setDeleteResourceInfo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Resource</AlertDialogTitle>
          </AlertDialogHeader>
          <div>Are you sure you want to delete this resource? This action cannot be undone.</div>
          {deleteResourceError && <div className="text-red-500 text-sm">{deleteResourceError}</div>}
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setDeleteResourceInfo(null)} disabled={deleteResourceLoading}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteResource} disabled={deleteResourceLoading}>{deleteResourceLoading ? 'Deleting...' : 'Delete'}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CourseBuilderPage;