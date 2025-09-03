import React, { useState } from 'react';
import { Button } from './button';
import { Input } from './input';
import { Label } from './label';
import { Textarea } from './textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './dialog';
import { CheckCircle, Briefcase, Globe, User, Mail, Phone, MapPin, Link, Award, Star, Zap } from 'lucide-react';
import api from '@/lib/api';

interface FreelanceFormProps {
  isOpen: boolean;
  onClose: () => void;
  courseTitle?: string;
  onSuccess?: () => void;
}

const FreelanceForm: React.FC<FreelanceFormProps> = ({ isOpen, onClose, courseTitle, onSuccess }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    whatsappNumber: '',
    location: '',
    skills: '',
    portfolioLink: '',
    experience: '',
    availability: '',
    certificateLink: '',
    whySelect: ''
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(api.freelanceApplication, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess(true);
        // Call onSuccess callback if provided
        if (onSuccess) {
          onSuccess();
        }
        // Note: Popup will stay open until user explicitly closes it
        // Form data will be reset when popup is closed
      } else {
        setError(data.message || 'Failed to submit application. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    // Reset form data and states when closing
    setFormData({
      fullName: '',
      email: '',
      whatsappNumber: '',
      location: '',
      skills: '',
      portfolioLink: '',
      experience: '',
      availability: '',
      certificateLink: '',
      whySelect: ''
    });
    setSuccess(false);
    setError(null);
    setLoading(false);
    onClose();
  };

  if (success) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">Application Submitted!</DialogTitle>
          </DialogHeader>
          <div className="text-center space-y-4 py-8">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Thank You!</h3>
            <p className="text-gray-600">
              Your freelance application has been submitted successfully. We will review your profile and get back to you soon!
            </p>
            
            {/* Join Community Button */}
            <div className="pt-4">
              <Button
                onClick={() => window.open('https://whatsapp.com/channel/0029Vb6xk84Lo4hc6NMcZM2o', '_blank')}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 text-sm"
              >
                📱 Join Community
              </Button>
              <p className="text-xs text-gray-500 mt-2">
                Follow the JoinNexora channel on WhatsApp
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            🚀 Apply for Freelance Opportunities
          </DialogTitle>
          <p className="text-center text-gray-600 mt-2">
            Complete this form to join our freelance network and get amazing projects!
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Decorative Header */}
          <div className="relative bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border border-blue-100">
            <div className="absolute top-4 right-4 flex space-x-2">
              <div className="w-3 h-3 bg-blue-400 rounded-full animate-pulse"></div>
              <div className="w-3 h-3 bg-purple-400 rounded-full animate-pulse"></div>
              <div className="w-3 h-3 bg-pink-400 rounded-full animate-pulse"></div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Course Completion</h3>
                <p className="text-sm text-gray-600">
                  {courseTitle ? `You've completed: ${courseTitle}` : 'You\'ve completed this course'}
                </p>
              </div>
            </div>
          </div>

          {/* Personal Information Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-lg font-semibold text-gray-800">
              <User className="w-5 h-5 text-blue-600" />
              <span>Personal Information</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-medium">
                  Full Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email Address <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="your.email@example.com"
                  required
                  className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="whatsappNumber" className="text-sm font-medium">
                  WhatsApp Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="whatsappNumber"
                  value={formData.whatsappNumber}
                  onChange={(e) => handleInputChange('whatsappNumber', e.target.value)}
                  placeholder="+1234567890 (with country code)"
                  required
                  className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location" className="text-sm font-medium">
                  Location / City <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  placeholder="Your city and country"
                  required
                  className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Professional Details Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-lg font-semibold text-gray-800">
              <Briefcase className="w-5 h-5 text-purple-600" />
              <span>Professional Details</span>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="skills" className="text-sm font-medium">
                  Skills <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="skills"
                  value={formData.skills}
                  onChange={(e) => handleInputChange('skills', e.target.value)}
                  placeholder="Describe your skills (e.g., Video Editing, Motion Graphics, 3D Animation, etc.)"
                  required
                  rows={3}
                  className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="portfolioLink" className="text-sm font-medium">
                  Portfolio Link <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="portfolioLink"
                  value={formData.portfolioLink}
                  onChange={(e) => handleInputChange('portfolioLink', e.target.value)}
                  placeholder="Google Drive, YouTube, Instagram, or other portfolio links"
                  required
                  className="border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="experience" className="text-sm font-medium">
                    Freelancing Experience <span className="text-red-500">*</span>
                  </Label>
                  <Select value={formData.experience} onValueChange={(value) => handleInputChange('experience', value)}>
                    <SelectTrigger className="border-gray-300 focus:border-purple-500 focus:ring-purple-500">
                      <SelectValue placeholder="Select your experience level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Beginner">Beginner (No experience)</SelectItem>
                      <SelectItem value="Intermediate">Intermediate (Some projects done)</SelectItem>
                      <SelectItem value="Advanced">Advanced (Worked with multiple clients)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="availability" className="text-sm font-medium">
                    Availability for Work <span className="text-red-500">*</span>
                  </Label>
                  <Select value={formData.availability} onValueChange={(value) => handleInputChange('availability', value)}>
                    <SelectTrigger className="border-gray-300 focus:border-purple-500 focus:ring-purple-500">
                      <SelectValue placeholder="Select your availability" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Part-time">Part-time Freelancing</SelectItem>
                      <SelectItem value="Full-time">Full-time Freelancing</SelectItem>
                      <SelectItem value="Weekend">Only Weekend Projects</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          {/* Course Completion Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-lg font-semibold text-gray-800">
              <Award className="w-5 h-5 text-yellow-600" />
              <span>Course Completion</span>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="certificateLink" className="text-sm font-medium">
                Certificate Link <span className="text-red-500">*</span>
              </Label>
              <Input
                id="certificateLink"
                value={formData.certificateLink}
                onChange={(e) => handleInputChange('certificateLink', e.target.value)}
                placeholder="Link to your course completion certificate"
                required
                className="border-gray-300 focus:border-yellow-500 focus:ring-yellow-500"
              />
            </div>
          </div>

          {/* Why Select You Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-lg font-semibold text-gray-800">
              <Star className="w-5 h-5 text-green-600" />
              <span>Why Should We Select You?</span>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="whySelect" className="text-sm font-medium">
                Tell us about yourself <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="whySelect"
                value={formData.whySelect}
                onChange={(e) => handleInputChange('whySelect', e.target.value)}
                placeholder="Describe why you would be a great fit for freelance projects. Share your passion, work ethic, and what makes you unique..."
                required
                rows={4}
                className="border-gray-300 focus:border-green-500 focus:ring-green-500"
              />
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="px-6"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="px-8 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Submitting...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Zap className="w-4 h-4" />
                  <span>Submit Application</span>
                </div>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default FreelanceForm;
