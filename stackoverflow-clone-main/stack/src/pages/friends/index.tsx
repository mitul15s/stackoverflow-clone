import Mainlayout from "@/layout/Mainlayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { UserPlus, Users, Search, Check, X, Trash2 } from "lucide-react";

const FriendsPage = () => {
  const { user } = useAuth();
  const [friends, setFriends] = useState<any[]>([]);
  const [friendRequests, setFriendRequests] = useState<any[]>([]);
  const [sentRequests, setSentRequests] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'search'>('friends');

  const fetchFriends = async () => {
    try {
      const res = await axiosInstance.get("/friendship/");
      setFriends(res.data.data || []);
    } catch (e) {
      console.error("Failed to fetch friends:", e);
    }
  };

  const fetchFriendRequests = async () => {
    try {
      const res = await axiosInstance.get("/friendship/requests?type=received");
      setFriendRequests(res.data.data || []);
    } catch (e) {
      console.error("Failed to fetch friend requests:", e);
    }
  };

  const fetchSentRequests = async () => {
    try {
      const res = await axiosInstance.get("/friendship/requests?type=sent");
      setSentRequests(res.data.data || []);
    } catch (e) {
      console.error("Failed to fetch sent requests:", e);
    }
  };

  const searchUsers = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    
    setLoading(true);
    try {
      const res = await axiosInstance.get(`/friendship/search?query=${encodeURIComponent(query)}`);
      setSearchResults(res.data.data || []);
    } catch (e) {
      console.error("Failed to search users:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchFriends();
      fetchFriendRequests();
      fetchSentRequests();
    }
  }, [user]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery) {
        searchUsers(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const sendFriendRequest = async (userId: string) => {
    try {
      await axiosInstance.post("/friendship/request", { recipientId: userId });
      toast.success("Friend request sent!");
      fetchSentRequests();
      searchUsers(searchQuery);
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Failed to send friend request");
    }
  };

  const respondToRequest = async (friendshipId: string, status: 'accepted' | 'declined') => {
    try {
      await axiosInstance.put(`/friendship/request/${friendshipId}`, { status });
      toast.success(`Friend request ${status}!`);
      fetchFriendRequests();
      fetchFriends();
    } catch (e: any) {
      toast.error("Failed to respond to friend request");
    }
  };

  const removeFriend = async (friendshipId: string) => {
    if (!confirm("Are you sure you want to remove this friend?")) return;
    
    try {
      await axiosInstance.delete(`/friendship/${friendshipId}`);
      toast.success("Friend removed");
      fetchFriends();
    } catch (e: any) {
      toast.error("Failed to remove friend");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'accepted':
        return <Badge variant="default">Friends</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'declined':
        return <Badge variant="destructive">Declined</Badge>;
      default:
        return <Badge variant="outline">None</Badge>;
    }
  };

  return (
    <Mainlayout>
      <div className="max-w-4xl mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-2xl">Friends & Connections</CardTitle>
            <div className="flex gap-2 mt-4">
              <Button 
                variant={activeTab === 'friends' ? 'default' : 'outline'}
                onClick={() => setActiveTab('friends')}
              >
                <Users className="w-4 h-4 mr-2" />
                Friends ({friends.length})
              </Button>
              <Button 
                variant={activeTab === 'requests' ? 'default' : 'outline'}
                onClick={() => setActiveTab('requests')}
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Requests ({friendRequests.length})
              </Button>
              <Button 
                variant={activeTab === 'search' ? 'default' : 'outline'}
                onClick={() => setActiveTab('search')}
              >
                <Search className="w-4 h-4 mr-2" />
                Find Friends
              </Button>
            </div>
          </CardHeader>
        </Card>

        {/* Friends Tab */}
        {activeTab === 'friends' && (
          <Card>
            <CardHeader>
              <CardTitle>Your Friends ({friends.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {friends.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p>No friends yet. Start by searching for people to connect with!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {friends.map((friend) => (
                    <div key={friend._id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                          {friend.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold">{friend.name}</div>
                          <div className="text-sm text-gray-500">{friend.email}</div>
                          <div className="text-xs text-gray-400">
                            Friends since {new Date(friend.friendsSince).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => removeFriend(friend.friendshipId)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Friend Requests Tab */}
        {activeTab === 'requests' && (
          <div className="space-y-6">
            {/* Received Requests */}
            <Card>
              <CardHeader>
                <CardTitle>Friend Requests ({friendRequests.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {friendRequests.length === 0 ? (
                  <p className="text-gray-500">No pending friend requests</p>
                ) : (
                  <div className="space-y-3">
                    {friendRequests.map((request) => (
                      <div key={request._id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold">
                            {request.requester.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold">{request.requester.name}</div>
                            <div className="text-sm text-gray-500">{request.requester.email}</div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            onClick={() => respondToRequest(request._id, 'accepted')}
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Accept
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => respondToRequest(request._id, 'declined')}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Decline
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sent Requests */}
            <Card>
              <CardHeader>
                <CardTitle>Sent Requests ({sentRequests.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {sentRequests.length === 0 ? (
                  <p className="text-gray-500">No sent friend requests</p>
                ) : (
                  <div className="space-y-3">
                    {sentRequests.map((request) => (
                      <div key={request._id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                            {request.recipient.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold">{request.recipient.name}</div>
                            <div className="text-sm text-gray-500">{request.recipient.email}</div>
                            <div className="text-xs text-gray-400">
                              Sent {new Date(request.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        {getStatusBadge(request.status)}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Search Tab */}
        {activeTab === 'search' && (
          <Card>
            <CardHeader>
              <CardTitle>Find Friends</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {loading && <p className="text-gray-500">Searching...</p>}

                {searchResults.length > 0 && (
                  <div className="space-y-3">
                    {searchResults.map((userResult) => (
                      <div key={userResult._id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gray-500 rounded-full flex items-center justify-center text-white font-semibold">
                            {userResult.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold">{userResult.name}</div>
                            <div className="text-sm text-gray-500">{userResult.email}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(userResult.friendshipStatus)}
                          {userResult.friendshipStatus === 'none' && (
                            <Button 
                              size="sm"
                              onClick={() => sendFriendRequest(userResult._id)}
                            >
                              <UserPlus className="w-4 h-4 mr-1" />
                              Add Friend
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {searchQuery && searchResults.length === 0 && !loading && (
                  <p className="text-gray-500">No users found matching "{searchQuery}"</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Mainlayout>
  );
};

export default FriendsPage;
