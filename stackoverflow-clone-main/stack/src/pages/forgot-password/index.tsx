import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Mainlayout from "@/layout/Mainlayout";
import axiosInstance from "@/lib/axiosinstance";
import { 
  Mail, 
  Phone, 
  Key, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle, 
  Clock,
  Shield,
  Eye,
  EyeOff
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useState, useEffect, useMemo } from "react";
import { toast } from "react-toastify";
import { countryCodes } from "@/lib/countryCodes";

const ForgotPasswordPage = () => {
  const router = useRouter();
  
  // Form states
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [resetMethod, setResetMethod] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dialCode, setDialCode] = useState("+91");
  const [tempPassword, setTempPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showTempPassword, setShowTempPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  
  // Phone validation helpers
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const digitsOnly = (s: string) => s.replace(/\D+/g, "");
  const maxLocalDigits = useMemo(() => {
    const cc = dialCode.replace('+','');
    return Math.max(4, 15 - cc.length); // E.164 total <= 15
  }, [dialCode]);
  const formatLocal = (code: string, digits: string) => {
    const groupsByCode: Record<string, number[]> = {
      "+1": [3,3,4],
      "+91": [5,5],
      "+44": [4,3,4],
      "+61": [4,3,3],
      "+81": [3,4,4],
    };
    const groups = groupsByCode[code] || [3,3,3,3,3];
    let out = "";
    let idx = 0;
    for (const g of groups) {
      if (idx >= digits.length) break;
      const next = digits.slice(idx, idx + g);
      out += (out ? " " : "") + next;
      idx += g;
    }
    if (idx < digits.length) out += " " + digits.slice(idx);
    return out;
  };
  const handlePhoneChange = (value: string) => {
    const digits = digitsOnly(value);
    const capped = digits.slice(0, maxLocalDigits);
    setPhone(capped);
    if (capped.length < Math.min(6, maxLocalDigits)) {
      setPhoneError("Enter at least 6 digits");
    } else {
      setPhoneError(null);
    }
  };
  
  // Status states
  const [loading, setLoading] = useState(false);
  const [canRequest, setCanRequest] = useState(true);
  const [requestsToday, setRequestsToday] = useState(0);
  const [hasActiveReset, setHasActiveReset] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState("");
  const [showGenerator, setShowGenerator] = useState(false);

  // Check reset status on component mount
  useEffect(() => {
    if (email) {
      checkResetStatus();
    }
  }, [email]);

  const checkResetStatus = async () => {
    if (!email) return;
    
    try {
      const res = await axiosInstance.get(`/password-reset/status?email=${encodeURIComponent(email)}`);
      setCanRequest(res.data.canRequestReset);
      setRequestsToday(res.data.requestsToday);
      setHasActiveReset(res.data.hasActiveReset);
    } catch (error) {
      console.error("Failed to check reset status:", error);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email && resetMethod === 'email') {
      toast.error("Please enter your email address");
      return;
    }
    
    if (!phone && resetMethod === 'phone') {
      toast.error("Please enter your phone number");
      return;
    }
    if (resetMethod === 'phone' && (phoneError || phone.length < 6)) {
      toast.error("Please enter a valid phone number");
      return;
    }

    setLoading(true);
    try {
      const fullPhone = resetMethod === 'phone'
        ? `${dialCode}${phone.replace(/^\+/, '').replace(/^0+/, '')}`
        : undefined;

      const res = await axiosInstance.post("/password-reset/request", {
        email: resetMethod === 'email' ? email : email, // Using email for both for now
        phone: fullPhone,
        resetMethod
      });

      toast.success("Password reset email sent! Check your inbox for the temporary password.");
      setStep('reset');
      setCanRequest(false);
      setRequestsToday(1);
      
    } catch (error: any) {
      const message = error.response?.data?.message || "Failed to send reset email";
      toast.error(message);
      
      if (error.response?.status === 429) {
        setCanRequest(false);
        setRequestsToday(error.response.data.requestsToday || 1);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!tempPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all fields");
      return;
    }
    
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long");
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post("/password-reset/reset", {
        email,
        tempPassword,
        newPassword
      });

      toast.success("Password reset successfully! You can now login with your new password.");
      router.push("/auth");
      
    } catch (error: any) {
      const message = error.response?.data?.message || "Failed to reset password";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const generateRandomPassword = async () => {
    try {
      const res = await axiosInstance.post("/password-reset/generate-password", {
        length: 12
      });
      
      setGeneratedPassword(res.data.password);
      setNewPassword(res.data.password);
      setConfirmPassword(res.data.password);
      toast.success("Random password generated!");
      
    } catch (error) {
      toast.error("Failed to generate password");
    }
  };

  return (
    <Mainlayout>
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold mb-2">
            {step === 'request' ? 'Forgot Password' : 'Reset Password'}
          </h1>
          <p className="text-gray-600">
            {step === 'request' 
              ? 'Enter your email or phone number to receive a temporary password'
              : 'Enter the temporary password from your email and set a new password'
            }
          </p>
        </div>

        {/* Daily Limit Warning */}
        {!canRequest && (
          <Card className="mb-6 border-yellow-200 bg-yellow-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-yellow-800">
                <AlertCircle className="w-5 h-5" />
                <div>
                  <p className="font-semibold">Daily Limit Reached</p>
                  <p className="text-sm">
                    You can only request password reset once per day. 
                    You've made {requestsToday} request(s) today. Please try again tomorrow.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 1: Request Reset */}
        {step === 'request' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="w-5 h-5" />
                Request Password Reset
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRequestReset} className="space-y-6">
                {/* Reset Method Selection */}
                <div>
                  <Label className="text-base font-semibold">Reset Method</Label>
                  <div className="flex gap-4 mt-2">
                    <Button
                      type="button"
                      variant={resetMethod === 'email' ? 'default' : 'outline'}
                      onClick={() => setResetMethod('email')}
                      className="flex items-center gap-2"
                    >
                      <Mail className="w-4 h-4" />
                      Email
                    </Button>
                    <Button
                      type="button"
                      variant={resetMethod === 'phone' ? 'default' : 'outline'}
                      onClick={() => setResetMethod('phone')}
                      className="flex items-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      Phone
                    </Button>
                  </div>
                </div>

                {/* Email Input */}
                {resetMethod === 'email' && (
                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      required
                    />
                  </div>
                )}

                {/* Phone Input */}
                {resetMethod === 'phone' && (
                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="flex gap-2">
                      <select
                        aria-label="Country code"
                        value={dialCode}
                        onChange={(e) => setDialCode(e.target.value)}
                        className="w-36 border rounded px-3 py-2 bg-white"
                      >
                        {countryCodes.map((c) => (
                          <option key={c.code} value={c.dial_code}>
                            {c.name} {c.dial_code}
                          </option>
                        ))}
                      </select>
                      <Input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => handlePhoneChange(e.target.value)}
                        placeholder="Enter phone number"
                        required
                      />
                    </div>
                    <div className="text-sm mt-1">
                      <span className="text-gray-600">Preview:</span>{" "}
                      <span className="font-mono">{dialCode} {formatLocal(dialCode, phone)}</span>
                      {phoneError && <span className="text-red-600 ml-2">({phoneError})</span>}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      Note: Phone reset will send the temporary password to your registered email
                    </p>
                  </div>
                )}

                {/* Security Info */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2 text-blue-800 mb-2">
                    <Shield className="w-4 h-4" />
                    <span className="font-semibold">Security Information</span>
                  </div>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• You can only request password reset once per day</li>
                    <li>• A temporary password will be sent to your email</li>
                    <li>• The temporary password expires in 24 hours</li>
                    <li>• You must change your password after logging in</li>
                  </ul>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button 
                    type="submit" 
                    disabled={loading || !canRequest || (resetMethod === 'phone' && (!!phoneError || !phone))}
                    className="flex-1"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4 mr-2" />
                        Send Reset Email
                      </>
                    )}
                  </Button>
                  <Link href="/auth">
                    <Button type="button" variant="outline" className="w-full sm:w-auto">
                      Back to Login
                    </Button>
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Reset Password */}
        {step === 'reset' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="w-5 h-5" />
                Reset Your Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleResetPassword} className="space-y-6">
                {/* Temporary Password */}
                <div>
                  <Label htmlFor="tempPassword">Temporary Password</Label>
                  <div className="relative">
                    <Input
                      id="tempPassword"
                      type={showTempPassword ? "text" : "password"}
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      placeholder="Enter temporary password from email"
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowTempPassword(!showTempPassword)}
                    >
                      {showTempPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Check your email for the temporary password
                  </p>
                </div>

                {/* New Password */}
                <div>
                  <Label htmlFor="newPassword">New Password</Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter your new password"
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your new password"
                    required
                  />
                </div>

                {/* Password Generator */}
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-green-800">
                      <RefreshCw className="w-4 h-4" />
                      <span className="font-semibold">Password Generator</span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateRandomPassword}
                    >
                      Generate
                    </Button>
                  </div>
                  <p className="text-sm text-green-700 mb-2">
                    Generate a secure password with only letters (no numbers or special characters)
                  </p>
                  {generatedPassword && (
                    <div className="bg-white p-3 rounded border">
                      <p className="font-mono text-sm break-all">{generatedPassword}</p>
                    </div>
                  )}
                </div>

                {/* Password Requirements */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-800 mb-2">Password Requirements:</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• At least 8 characters long</li>
                    <li>• Must contain uppercase and lowercase letters</li>
                    <li>• No numbers or special characters allowed</li>
                    <li>• Example: AbCdEfGhIjKl</li>
                  </ul>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="flex-1"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Resetting...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Reset Password
                      </>
                    )}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setStep('request')}
                    className="w-full sm:w-auto"
                  >
                    Back
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </Mainlayout>
  );
};

export default ForgotPasswordPage;
