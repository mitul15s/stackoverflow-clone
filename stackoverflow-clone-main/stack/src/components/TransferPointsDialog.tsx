import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/lib/axiosinstance";
import { toast } from "react-toastify";

interface User {
  _id: string;
  name: string;
  email: string;
  points: number;
}

interface Props {
  currentUserId: string;
  currentUserPoints: number;
  onTransferred?: (delta: number) => void;
}

const TransferPointsDialog: React.FC<Props> = ({ currentUserId, currentUserPoints, onTransferred }) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pointsToTransfer, setPointsToTransfer] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchTerm.length < 3) {
      setSearchResults([]);
      return;
    }
    const fetchUsers = async () => {
      try {
        const res = await axiosInstance.get("/user/getalluser");
        const filtered = res.data.data
          .filter((u: User) => u._id !== currentUserId)
          .filter(
            (user: User) =>
              user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
              user.email.toLowerCase().includes(searchTerm.toLowerCase())
          );
        setSearchResults(filtered);
      } catch (error) {
        toast.error("Failed to fetch users");
      }
    };
    fetchUsers();
  }, [searchTerm]);

  const handleTransfer = async () => {
    if (!selectedUser) {
      toast.error("Please select a user to transfer points");
      return;
    }
    if (pointsToTransfer <= 0) {
      toast.error("Please enter a valid number of points");
      return;
    }
    setLoading(true);
    try {
      await axiosInstance.post("/user/transfer-points", {
        recipientId: selectedUser._id,
        pointsToTransfer: pointsToTransfer,
      });
      toast.success(`Transferred ${pointsToTransfer} points to ${selectedUser.name}`);
      if (onTransferred) onTransferred(-pointsToTransfer);
      setOpen(false);
      setSearchTerm("");
      setSelectedUser(null);
      setPointsToTransfer(0);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Transfer failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={currentUserPoints < 10}>
          {currentUserPoints < 10 ? "Transfer (need 10+)" : "Transfer Points"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Transfer Points</DialogTitle>
        </DialogHeader>
        <div className="text-sm text-gray-600">You have <span className="font-semibold">{currentUserPoints}</span> points.</div>
        <div className="space-y-4">
          <Input
            placeholder="Search user by name or email"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchResults.length > 0 && (
            <div className="max-h-40 overflow-y-auto border rounded p-2">
              {searchResults.map((user) => (
                <div
                  key={user._id}
                  className={`p-2 cursor-pointer rounded ${
                    selectedUser?._id === user._id ? "bg-blue-100" : ""
                  }`}
                  onClick={() => setSelectedUser(user)}
                >
                  {user.name} ({user.email}) - Points: {user.points}
                </div>
              ))}
            </div>
          )}
          <Input
            type="number"
            placeholder="Points to transfer"
            value={pointsToTransfer}
            onChange={(e) => setPointsToTransfer(Number(e.target.value))}
            min={1}
          />
          <Button onClick={handleTransfer} disabled={loading}>
            {loading ? "Transferring..." : "Transfer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TransferPointsDialog;
