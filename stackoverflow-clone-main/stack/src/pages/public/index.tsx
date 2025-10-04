import Mainlayout from "@/layout/Mainlayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { firebaseApp } from "@/lib/firebase";
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Heart, Share2, MessageCircle, Users, Plus, UserPlus } from "lucide-react";

const PublicPage = () => {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [feed, setFeed] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [quota, setQuota] = useState<any>(null);
  const [showComments, setShowComments] = useState<{ [key: string]: boolean }>({});
  const [newComment, setNewComment] = useState<{ [key: string]: string }>({});
  const [friends, setFriends] = useState<any[]>([]);
  const [showFriends, setShowFriends] = useState(false);

  const fetchFeed = async () => {
    try {
      const res = await axiosInstance.get("/public/feed");
      setFeed(res.data.data || []);
    } catch (e) {
      // ignore
    }
  };

  const fetchQuota = async () => {
    if (!user) return;
    try {
      const res = await axiosInstance.get("/public/quota");
      setQuota(res.data);
    } catch (e) {
      // ignore
    }
  };

  const fetchFriends = async () => {
    if (!user) return;
    try {
      const res = await axiosInstance.get("/friendship/");
      setFriends(res.data.data || []);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    fetchFeed();
    fetchQuota();
    fetchFriends();
  }, [user]);

  const handleUpload = async () => {
    if (!user) {
      toast.info("Please login to post");
      return;
    }
    
    if (!content.trim() && !file) {
      toast.error("Please add some content or select a file");
      return;
    }

    setLoading(true);
    try {
      let mediaUrl = "";
      let mediaType = "text";
      
      if (file) {
        const storage = getStorage(firebaseApp);
        const filePath = `public/${user._id}/${Date.now()}_${file.name}`;
        const storageRef = ref(storage, filePath);
        await uploadBytes(storageRef, file);
        mediaUrl = await getDownloadURL(storageRef);
        mediaType = file.type.startsWith("video") ? "video" : "image";
      }
      
      const resp = await axiosInstance.post("/public/post", {
        content,
        mediaUrl,
        mediaType,
      });
      
      if (resp.data.data) {
        toast.success("Posted successfully!");
        setContent("");
        setFile(null);
        fetchFeed();
        fetchQuota();
      }
    } catch (e: any) {
      const msg = e.response?.data?.message || "Failed to post";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const toggleLike = async (id: string) => {
    try {
      await axiosInstance.post(`/public/like/${id}`);
      fetchFeed();
    } catch {}
  };

  const share = async (id: string) => {
    try {
      await axiosInstance.post(`/public/share/${id}`);
      fetchFeed();
      toast.info("Shared");
    } catch {}
  };

  const addComment = async (postId: string) => {
    const comment = newComment[postId];
    if (!comment?.trim()) return;
    
    try {
      await axiosInstance.post(`/public/comment/${postId}`, { content: comment });
      setNewComment({ ...newComment, [postId]: "" });
      fetchFeed();
      toast.success("Comment added");
    } catch (e: any) {
      toast.error("Failed to add comment");
    }
  };

  const toggleComments = (postId: string) => {
    setShowComments({ ...showComments, [postId]: !showComments[postId] });
  };

  return (
    <Mainlayout>
      <div className="max-w-4xl mx-auto">
        {/* Header with quota info */}
        {user && quota && (
          <Card className="mb-6">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">Public Space</CardTitle>
                <div className="flex items-center gap-4">
                  <Badge variant={quota.allowed ? "default" : "destructive"}>
                    Posts: {quota.used}/{quota.quota === Infinity ? "∞" : quota.quota}
                  </Badge>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowFriends(!showFriends)}
                  >
                    <Users className="w-4 h-4 mr-2" />
                    Friends ({friends.length})
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>
        )}

        {/* Friends list */}
        {showFriends && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Your Friends</CardTitle>
            </CardHeader>
            <CardContent>
              {friends.length === 0 ? (
                <p className="text-gray-500">No friends yet. Add friends to increase your posting quota!</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {friends.map((friend) => (
                    <div key={friend._id} className="flex items-center gap-2 p-2 border rounded">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm">
                        {friend.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm">{friend.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Create post */}
        {user && (
          <Card className="mb-6">
            <CardContent className="p-4 space-y-3">
              <Textarea
                placeholder="What's on your mind?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="min-h-[100px]"
              />
              <Input 
                type="file" 
                accept="image/*,video/*" 
                onChange={(e) => setFile(e.target.files?.[0] || null)} 
              />
              <div className="flex gap-2">
                <Button 
                  onClick={handleUpload} 
                  disabled={loading || !quota?.allowed} 
                  className="bg-blue-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {loading ? "Posting..." : "Post"}
                </Button>
                {!quota?.allowed && (
                  <span className="text-sm text-red-500 flex items-center">
                    {quota?.reason || "Cannot post"}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {feed.map((p) => (
            <Card key={p._id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                    {p.userName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-semibold">{p.userName}</div>
                    <div className="text-sm text-gray-500">
                      {new Date(p.createdAt).toLocaleDateString()} at {new Date(p.createdAt).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
                
                {p.content && (
                  <div className="text-gray-800 whitespace-pre-wrap">{p.content}</div>
                )}
                
                {p.mediaUrl && (
                  <div className="rounded-lg overflow-hidden">
                    {p.mediaType === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.mediaUrl} alt="media" className="max-h-96 w-full object-cover" />
                    ) : p.mediaType === "video" ? (
                      <video src={p.mediaUrl} controls className="max-h-96 w-full" />
                    ) : null}
                  </div>
                )}
                
                <div className="flex items-center gap-6 pt-2 border-t">
                  <button 
                    onClick={() => toggleLike(p._id)}
                    className="flex items-center gap-2 text-gray-600 hover:text-red-500 transition-colors"
                  >
                    <Heart className={`w-5 h-5 ${p.likes?.includes(user?._id) ? 'fill-red-500 text-red-500' : ''}`} />
                    <span>{p.likes?.length || 0}</span>
                  </button>
                  
                  <button 
                    onClick={() => toggleComments(p._id)}
                    className="flex items-center gap-2 text-gray-600 hover:text-blue-500 transition-colors"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{p.comments?.length || 0}</span>
                  </button>
                  
                  <button 
                    onClick={() => share(p._id)}
                    className="flex items-center gap-2 text-gray-600 hover:text-green-500 transition-colors"
                  >
                    <Share2 className="w-5 h-5" />
                    <span>{p.shares || 0}</span>
                  </button>
                </div>

                {/* Comments section */}
                {showComments[p._id] && (
                  <div className="border-t pt-3 space-y-3">
                    {/* Add comment */}
                    {user && (
                      <div className="flex gap-2">
                        <Input
                          placeholder="Write a comment..."
                          value={newComment[p._id] || ""}
                          onChange={(e) => setNewComment({ ...newComment, [p._id]: e.target.value })}
                          onKeyPress={(e) => e.key === 'Enter' && addComment(p._id)}
                        />
                        <Button 
                          size="sm" 
                          onClick={() => addComment(p._id)}
                          disabled={!newComment[p._id]?.trim()}
                        >
                          Post
                        </Button>
                      </div>
                    )}
                    
                    {/* Display comments */}
                    <div className="space-y-2">
                      {p.comments?.map((comment: any, index: number) => (
                        <div key={index} className="flex gap-3 p-2 bg-gray-50 rounded">
                          <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-sm">
                            {comment.userName.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{comment.userName}</div>
                            <div className="text-sm text-gray-700">{comment.content}</div>
                            <div className="text-xs text-gray-500">
                              {new Date(comment.createdAt).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Mainlayout>
  );
};

export default PublicPage;

