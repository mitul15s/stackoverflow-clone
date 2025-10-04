import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Mainlayout from "@/layout/Mainlayout";
import { useAuth } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import { Plus, X, Video, Clock, Mail, CheckCircle, AlertCircle } from "lucide-react";
import { useRouter } from "next/router";
import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useClientTime } from "@/hooks/useClientTime";

const index = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { formattedTime, isClient } = useClientTime(60000); // Update every minute
  
  const [formData, setFormData] = useState({
    title: "",
    body: "",
    tags: [] as string[],
  });
  const [newTag, setNewTag] = useState("");
  
  // Video upload states
  const [isVideoQuestion, setIsVideoQuestion] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [uploadTimeAllowed, setUploadTimeAllowed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverConnected, setServerConnected] = useState(true);

  // Check upload time on component mount
  useEffect(() => {
    checkUploadTime();
    
    // Update upload time check every minute
    const timeInterval = setInterval(() => {
      checkUploadTime();
    }, 60000);

    return () => clearInterval(timeInterval);
  }, []);

  const checkUploadTime = async () => {
    try {
      const res = await axiosInstance.get("/otp/check-time");
      setUploadTimeAllowed(res.data.allowed);
      setServerConnected(true);
    } catch (error: any) {
      console.error("Failed to check upload time:", error);
      setServerConnected(false);
      // Set default behavior when server is not available
      // Allow video uploads by default, but show warning
      setUploadTimeAllowed(true);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { id, value } = e.target;
    if (id === "tags") {
      const tagarray = value
        .split(/[s,]+/)
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);
      setFormData((prev) => ({ ...prev, tags: tagarray }));
    } else {
      setFormData((prev) => ({ ...prev, [id]: value }));
    }
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (50MB)
      const maxSize = 50 * 1024 * 1024;
      if (file.size > maxSize) {
        toast.error("Video file size must be less than 50MB");
        return;
      }

      // Validate file type
      const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/webm'];
      if (!allowedTypes.includes(file.type)) {
        toast.error("Only video files (MP4, AVI, MOV, WMV, WEBM) are allowed");
        return;
      }

      setVideoFile(file);
    }
  };

  const sendOTP = async () => {
    if (!otpEmail) {
      toast.error("Please enter your email");
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post("/otp/send", { email: otpEmail });
      setOtpSent(true);
      toast.success("OTP sent to your email");
    } catch (error: any) {
      console.error("OTP send error:", error);
      if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
        toast.error("Server connection failed. Please check if the server is running.");
      } else {
        toast.error(error.response?.data?.message || "Failed to send OTP");
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (!otpCode) {
      toast.error("Please enter the OTP");
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post("/otp/verify", { 
        email: otpEmail, 
        otp: otpCode 
      });
      setOtpVerified(true);
      toast.success("OTP verified successfully");
    } catch (error: any) {
      console.error("OTP verify error:", error);
      if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
        toast.error("Server connection failed. Please check if the server is running.");
      } else {
        toast.error(error.response?.data?.message || "Failed to verify OTP");
      }
    } finally {
      setLoading(false);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please login to ask question");
      router.push("/auth");
      return;
    }

    setLoading(true);
    try {
      if (isVideoQuestion) {
        // Handle video question upload
        if (!videoFile) {
          toast.error("Please select a video file");
          setLoading(false);
          return;
        }

        if (!otpVerified) {
          toast.error("Please verify OTP before uploading video");
          setLoading(false);
          return;
        }

        const formDataToSend = new FormData();
        formDataToSend.append('video', videoFile);
        formDataToSend.append('questiontitle', formData.title);
        formDataToSend.append('questionbody', formData.body);
        formDataToSend.append('questiontags', JSON.stringify(formData.tags));
        formDataToSend.append('email', otpEmail);
        formDataToSend.append('otp', otpCode);

        const res = await axiosInstance.post("/video-question/upload", formDataToSend, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        if (res.data.data) {
          toast.success("Video question uploaded successfully");
          router.push("/");
        }
      } else {
        // Handle regular text question
        const res = await axiosInstance.post("/question/ask", {
          postquestiondata: {
            questiontitle: formData.title,
            questionbody: formData.body,
            questiontags: formData.tags,
            userposted: user.name,
            userid: user?._id,
          },
        });
        if (res.data.data) {
          toast.success("Question posted successfully");
          router.push("/");
        }
      }
    } catch (error: any) {
      console.log(error);
      toast.error(error.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };
  const handleAddTag = (e: any) => {
    e.preventDefault();
    const trimmedTag = newTag.trim();
    if (trimmedTag && !formData.tags.includes(trimmedTag)) {
      setFormData({ ...formData, tags: [...formData.tags, trimmedTag] });
      setNewTag("");
    }
  };
  const handleRemoveTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((tag: any) => tag !== tagToRemove),
    });
  };
  return (
    <Mainlayout>
      <div className="max-w-6xl mx-auto">
        <h1 className="text-xl lg:text-2xl font-semibold mb-6">
          Ask a public question
        </h1>

        {/* Question Type Selection */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex gap-4">
              <Button
                type="button"
                variant={!isVideoQuestion ? "default" : "outline"}
                onClick={() => setIsVideoQuestion(false)}
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Text Question
              </Button>
              <Button
                type="button"
                variant={isVideoQuestion ? "default" : "outline"}
                onClick={() => setIsVideoQuestion(true)}
                className="flex items-center gap-2"
                disabled={!uploadTimeAllowed}
              >
                <Video className="w-4 h-4" />
                Video Question
                {!uploadTimeAllowed && (
                  <Clock className="w-4 h-4 ml-1" />
                )}
              </Button>
            </div>
            
            {/* Time restriction info - always show for video questions */}
            <div className="mt-3 p-3 border rounded-lg bg-blue-50 border-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-blue-800">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm font-medium">
                    📹 Video Upload Schedule: 2:00 PM - 7:00 PM only
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${serverConnected ? (uploadTimeAllowed ? 'bg-green-500' : 'bg-red-500') : 'bg-gray-400'}`}></div>
                  <div className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded">
                    Current: {formattedTime}
                  </div>
                </div>
              </div>
              <p className="text-xs text-blue-600 mt-1">
                Video questions can only be uploaded during these hours for security and moderation purposes.
              </p>
              {!serverConnected && (
                <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                  <div className="flex items-center gap-2 text-yellow-800">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-xs">
                      Server connection unavailable. Time restrictions cannot be verified.
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            {isVideoQuestion && !uploadTimeAllowed && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm font-semibold">
                    ⚠️ Video uploads are currently not allowed
                  </span>
                </div>
                <p className="text-xs text-red-600 mt-1">
                  Please try again between 2:00 PM and 7:00 PM. Current time restrictions are in place for better content moderation.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg lg:text-xl">
                {isVideoQuestion ? "Upload a video question" : "Writing a good question"}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="title" className="text-base font-semibold">
                  Title
                </Label>
                <p className="text-sm text-gray-600 mb-2">
                  Be specific and imagine you're asking a question to another
                  person.
                </p>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. How to center a div in CSS?"
                  className="w-full"
                />
              </div>

              <div>
                <Label htmlFor="body" className="text-base font-semibold">
                  What are the details of your problem?
                </Label>
                <p className="text-sm text-gray-600 mb-2">
                  Introduce the problem and expand on what you put in the title.
                  Minimum 20 characters.
                </p>
                <Textarea
                  id="body"
                  value={formData.body}
                  onChange={handleChange}
                  placeholder="Describe your problem in detail..."
                  className="min-h-32 lg:min-h-48 w-full"
                />
              </div>

              {/* Video Upload Section */}
              {isVideoQuestion && (
                <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Video className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg font-semibold text-blue-800">Video Upload</h3>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded">
                      <Clock className="w-3 h-3" />
                      <span>2PM - 7PM Only</span>
                    </div>
                  </div>
                  
                  {/* OTP Verification */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      <span className="text-sm font-medium">Email Verification Required</span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="otpEmail">Your Email</Label>
                        <Input
                          id="otpEmail"
                          type="email"
                          value={otpEmail}
                          onChange={(e) => setOtpEmail(e.target.value)}
                          placeholder="Enter your email"
                          disabled={otpSent}
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          onClick={sendOTP}
                          disabled={!otpEmail || otpSent || loading}
                          className="w-full"
                        >
                          {loading ? "Sending..." : otpSent ? "OTP Sent" : "Send OTP"}
                        </Button>
                      </div>
                    </div>

                    {otpSent && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="otpCode">Enter OTP</Label>
                          <Input
                            id="otpCode"
                            type="text"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="Enter 6-digit OTP"
                            maxLength={6}
                            disabled={otpVerified}
                          />
                        </div>
                        <div className="flex items-end">
                          <Button
                            type="button"
                            onClick={verifyOTP}
                            disabled={!otpCode || otpVerified || loading}
                            className="w-full"
                          >
                            {loading ? "Verifying..." : otpVerified ? "Verified" : "Verify OTP"}
                          </Button>
                        </div>
                      </div>
                    )}

                    {otpVerified && (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="w-4 h-4" />
                        <span className="text-sm">Email verified successfully!</span>
                      </div>
                    )}
                  </div>

                  {/* Video File Upload */}
                  <div>
                    <Label htmlFor="videoFile">Select Video File</Label>
                    <Input
                      id="videoFile"
                      type="file"
                      accept="video/*"
                      onChange={handleVideoFileChange}
                      className="mt-1"
                    />
                    <div className="text-xs text-gray-600 mt-1 space-y-1">
                      <p>• Maximum file size: 50MB</p>
                      <p>• Maximum duration: 2 minutes</p>
                      <p>• Supported formats: MP4, AVI, MOV, WMV, WEBM</p>
                      <p className="text-blue-600 font-medium">• Upload time: 2:00 PM - 7:00 PM only</p>
                    </div>
                    {videoFile && (
                      <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                        <div className="flex items-center gap-2 text-green-700">
                          <CheckCircle className="w-4 h-4" />
                          <span className="text-sm">
                            Selected: {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(2)} MB)
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              <div>
                <Label htmlFor="tags" className="text-base font-semibold">
                  Tags
                </Label>
                <p className="text-sm text-gray-600 mb-2">
                  Add up to 5 tags to describe what your question is about.
                </p>
                <div className="flex gap-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="e.g. javascript react nextjs"
                    className="w-full"
                  />
                  <Button
                    onClick={handleAddTag}
                    variant="outline"
                    size="sm"
                    type="button"
                    className="bg-orange-600 text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag: any) => {
                    return (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="bg-orange-100 text-orange-800 flex items-center gap-1"
                      >
                        {tag}
                        <button
                          onClick={() => handleRemoveTag(tag)}
                          className="ml-1 hover:text-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                <Button 
                  type="submit" 
                  className="bg-blue-600 text-white"
                  disabled={loading || (isVideoQuestion && (!otpVerified || !videoFile))}
                >
                  {loading ? (
                    "Processing..."
                  ) : isVideoQuestion ? (
                    "Upload Video Question"
                  ) : (
                    "Review your question"
                  )}
                </Button>
                {isVideoQuestion && (!otpVerified || !videoFile) && (
                  <span className="text-sm text-gray-500 flex items-center">
                    {!otpVerified && "Please verify OTP"}
                    {!otpVerified && !videoFile && " and "}
                    {!videoFile && "select a video file"}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </Mainlayout>
  );
};

export default index;
