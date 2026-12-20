"use client";

import React, { useState, useEffect } from "react";
import { Play, Square, MapPin, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDuration } from "@/lib/utils";
import { apiClient } from "@/lib/api-client";

interface AttendanceRecord {
  id: string;
  status: string;
  startTimestamp: string;
  endTimestamp?: string | null;
  durationMinutes: number;
  isLate: boolean;
  lateMinutes: number;
}

interface AttendanceTrackerProps {
  initialRecord?: AttendanceRecord | null;
  onRequestCorrection?: () => void;
  onSessionChange?: () => void;
}

export function AttendanceTracker({ initialRecord, onRequestCorrection, onSessionChange }: AttendanceTrackerProps) {
  const [record, setRecord] = useState<AttendanceRecord | null>(initialRecord || null);
  const [loading, setLoading] = useState<boolean>(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(0);

  // Poll today's status on mount
  const fetchStatus = async () => {
    try {
      const res = await apiClient("/api/attendance/status");
      const data = await res.json();
      if (res.ok && data.record) {
        setRecord(data.record);
      } else {
        setRecord(null);
      }
    } catch (err) {
      console.error("Failed to load attendance status:", err);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // Update live elapsed timer if an active session is running
  useEffect(() => {
    if (!record || record.endTimestamp) {
      setElapsedMinutes(record?.durationMinutes || 0);
      return;
    }

    const start = new Date(record.startTimestamp).getTime();
    const updateElapsed = () => {
      const diffMinutes = Math.floor((Date.now() - start) / 60000);
      setElapsedMinutes(Math.max(0, diffMinutes));
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 30000); // every 30s
    return () => clearInterval(interval);
  }, [record]);

  // Request browser GPS position
  const getCoordinates = (): Promise<{ latitude: number; longitude: number; accuracy: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported by your browser."));
        return;
      }

      setLocationStatus("Acquiring GPS location coordinates...");
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocationStatus("GPS coordinates acquired.");
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          });
        },
        (error) => {
          let message = "Unable to retrieve your location.";
          if (error.code === error.PERMISSION_DENIED) {
            message = "Location permission denied. Please enable location access in your browser or request a manual correction.";
          } else if (error.code === error.TIMEOUT) {
            message = "Location request timed out. Please try again.";
          }
          reject(new Error(message));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  // Start Attendance Action
  const handleStartAttendance = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      let coords: { latitude?: number; longitude?: number; accuracy?: number } = {};
      try {
        coords = await getCoordinates();
      } catch (locErr: any) {
        setErrorMessage(locErr.message);
        setLoading(false);
        setLocationStatus(null);
        return;
      }

      const res = await apiClient("/api/attendance/start", {
        method: "POST",
        body: JSON.stringify(coords),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to start attendance.");
      }

      setRecord(data.record);
      setLocationStatus(null);
      if (onSessionChange) onSessionChange();
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Stop Attendance Action
  const handleStopAttendance = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      let coords: { latitude?: number; longitude?: number; accuracy?: number } = {};
      try {
        coords = await getCoordinates();
      } catch (locErr: any) {
        setErrorMessage(locErr.message);
        setLoading(false);
        setLocationStatus(null);
        return;
      }

      const res = await apiClient("/api/attendance/stop", {
        method: "POST",
        body: JSON.stringify(coords),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to stop attendance.");
      }

      setRecord(data.record);
      setLocationStatus(null);
      if (onSessionChange) onSessionChange();
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isSessionActive = record && !record.endTimestamp;
  const isSessionCompleted = record && !!record.endTimestamp;

  return (
    <Card className="border-slate-200 shadow-sm overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-slate-900 to-navy-900 text-white p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-400" />
              Daily Attendance Tracker
            </CardTitle>
            <CardDescription className="text-slate-300 text-xs">
              Record check-in and check-out with verified browser geolocation
            </CardDescription>
          </div>

          <div>
            {isSessionActive && (
              <Badge variant="warning" className="animate-pulse px-3 py-1 text-xs">
                Active Session
              </Badge>
            )}
            {isSessionCompleted && (
              <Badge variant="success" className="px-3 py-1 text-xs">
                Completed
              </Badge>
            )}
            {!record && (
              <Badge variant="secondary" className="px-3 py-1 text-xs">
                Not Started
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Active / Duration Display */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div>
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Clock In Time
            </span>
            <p className="text-base font-bold text-slate-800 mt-0.5">
              {record ? new Date(record.startTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--:--"}
            </p>
            {record?.isLate && (
              <span className="text-[11px] font-semibold text-amber-600 block mt-0.5">
                Late by {record.lateMinutes} mins
              </span>
            )}
          </div>

          <div>
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Clock Out Time
            </span>
            <p className="text-base font-bold text-slate-800 mt-0.5">
              {record?.endTimestamp
                ? new Date(record.endTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : isSessionActive
                ? "In Progress"
                : "--:--"}
            </p>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Working Duration
            </span>
            <p className="text-base font-bold text-blue-600 mt-0.5">
              {record ? formatDuration(elapsedMinutes) : "0h 0m"}
            </p>
          </div>
        </div>

        {/* Location Status Banner */}
        {locationStatus && (
          <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800">
            <MapPin className="h-4 w-4 animate-bounce text-blue-600" />
            <span>{locationStatus}</span>
          </div>
        )}

        {/* Error Notification */}
        {errorMessage && (
          <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 mt-0.5 text-rose-600 flex-shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold">{errorMessage}</p>
              {onRequestCorrection && (
                <button
                  type="button"
                  onClick={onRequestCorrection}
                  className="text-blue-600 underline font-medium hover:text-blue-800"
                >
                  Submit a manual attendance correction request
                </button>
              )}
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {!record && (
            <Button
              onClick={handleStartAttendance}
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 px-6"
            >
              <Play className="h-4 w-4 fill-white" />
              {loading ? "Verifying GPS..." : "Start Attendance"}
            </Button>
          )}

          {isSessionActive && (
            <Button
              onClick={handleStopAttendance}
              disabled={loading}
              variant="destructive"
              className="gap-2 px-6 shadow-md"
            >
              <Square className="h-4 w-4 fill-white" />
              {loading ? "Recording Check-out..." : "Stop Attendance"}
            </Button>
          )}

          {isSessionCompleted && (
            <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Your attendance for today has been completed and verified.
            </div>
          )}

          {onRequestCorrection && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRequestCorrection}
              className="ml-auto text-xs text-slate-600"
            >
              Request Correction
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
