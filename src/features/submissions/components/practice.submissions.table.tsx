// Bảng hiển thị danh sách bài nộp và yêu cầu phúc khảo phần luyện tập.
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Tooltip, DatePicker } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import {
  FileCheck2,
  Clock,
  CheckCircle2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/data.table";
import { TableTextCell } from "@/components/table.text.cell";
import { CustomSelect } from "@/components/custom.select";
import { StatCard } from "@/components/stat.card";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { usePermission } from "@/features/rbac/hooks/use.permission";
import { GradingClaimBadge } from "@/features/submissions/components/grading.claim.badge";
import { PracticeTeacherAssessmentCell } from "@/features/submissions/components/practice.teacher.assessment.cell";
import { toast } from "@/store/toast.store";
import {
  practiceReviewService,
  type PracticeSkill,
  type PracticeSubmission,
} from "@/features/submissions/services/practice.review.service";
import {
  practiceScoreLabel,
  practiceDateLabel,
  practiceExerciseLabels,
} from "@/features/submissions/helpers/practice.submission.display";
import { userService } from "@/features/users/services/user.service";
import { resolveMediaUrl } from "@/lib/media.utils";

const { RangePicker } = DatePicker;

export function PracticeSubmissionsTable({
  skill,
  onOpenReview,
}: {
  skill: PracticeSkill;
  onOpenReview?: (id: string) => void;
}) {
  const navigate = useNavigate();
  const [status, setStatus] = useState("ALL");
  const [standard, setStandard] = useState("ALL");
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<
    [Dayjs | null, Dayjs | null] | null
  >(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const user = useAuthStore((state) => state.user);
  const { isAdmin, can } = usePermission();
  const canViewUserProfile =
    can("GET", "/users/admin/users") || can("GET", "/users/profile/:userId");
  const canGrade =
    can("POST", "/practice/admin/submissions/:skill/:id/independent/:action") ||
    can("POST", "/practice/admin/submissions/:skill/:id/review");
  const canOpenDetail =
    can("GET", "/practice/admin/submissions/:skill/:id") ||
    can("POST", "/practice/admin/submissions/:skill/:id/independent/:action");
  const client = useQueryClient();

  const fromDate = dateRange?.[0]
    ? dateRange[0].startOf("day").toISOString()
    : undefined;
  const toDate = dateRange?.[1]
    ? dateRange[1].endOf("day").toISOString()
    : undefined;

  const query = useQuery({
    queryKey: [
      "practice-submissions",
      user?.user_id,
      skill,
      status,
      standard,
      search,
      fromDate,
      toDate,
      page,
      pageSize,
    ],
    refetchInterval: 15000,
    queryFn: () =>
      practiceReviewService.list(skill, {
        status,
        search,
        page,
        limit: pageSize,
        ...(standard === "ALL" ? {} : { standard }),
        ...(fromDate ? { from_date: fromDate } : {}),
        ...(toDate ? { to_date: toDate } : {}),
      }),
  });

  const items = useMemo(() => query.data?.items || [], [query.data?.items]);

  const displayItems = useMemo(() => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) return items;
    const start = dateRange[0].startOf("day");
    const end = dateRange[1].endOf("day");
    return items.filter((item) => {
      const dateVal = item.submitted_at || item.created_at;
      if (!dateVal) return true;
      const d = dayjs(dateVal);
      return (
        (d.isAfter(start) || d.isSame(start)) &&
        (d.isBefore(end) || d.isSame(end))
      );
    });
  }, [items, dateRange]);
  const userIds = useMemo(
    () => [...new Set(items.map((it) => it.user_id).filter(Boolean))],
    [items]
  );

  const profilesQuery = useQuery({
    queryKey: ["practice-submissions-user-profiles", userIds],
    enabled: userIds.length > 0 && canViewUserProfile,
    queryFn: async () => {
      const map = new Map<
        string,
        {
          full_name?: string | null;
          email?: string | null;
          avatar_url?: string | null;
        }
      >();
      await Promise.all(
        userIds.map(async (id) => {
          try {
            const p = await userService.getProfileById(id);
            if (p) map.set(id, p);
          } catch {
            return;
          }
        })
      );
      return map;
    },
    staleTime: 60000,
  });
  const profilesMap = profilesQuery.data;

  const retry = useMutation({
    mutationFn: (id: string) => practiceReviewService.retry(skill, id),
    onSuccess: () => {
      toast.success("Đã chấm lại bài luyện tập");
      void client.invalidateQueries({ queryKey: ["practice-submissions"] });
    },
    onError: (error: Error) =>
      toast.error(
        error.message || "Chưa chấm được, bài vẫn được giữ để thử lại"
      ),
  });

  const columns: DataTableColumn<PracticeSubmission>[] = [
    {
      key: "student",
      dataIndex: "user_full_name",
      title: "Học viên",
      sortable: true,
      width: 220,
      render: (item) => {
        const profile = profilesMap?.get(item.user_id);
        const displayName =
          item.user_full_name ||
          profile?.full_name ||
          item.user_email ||
          profile?.email ||
          item.user_id ||
          "Học viên";
        const email = item.user_email || profile?.email || "";
        const avatarSrc = item.user_avatar || profile?.avatar_url || undefined;
        const initials = (displayName.charAt(0) || "H").toUpperCase();
        return (
          <div className="flex items-center gap-2.5 min-w-0 w-full">
            <div className="relative w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-white text-[11px] shrink-0 shadow-2xs overflow-hidden">
              <span>{initials}</span>
              {avatarSrc ? (
                <img
                  src={resolveMediaUrl(avatarSrc)}
                  alt={displayName}
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <Tooltip
                title={displayName}
                placement="topLeft"
                mouseEnterDelay={0.3}
              >
                <p className="font-semibold text-slate-900 dark:text-slate-100 text-xs truncate block w-full">
                  {displayName}
                </p>
              </Tooltip>
              {email ? (
                <p
                  className="text-[11px] text-slate-400 truncate block w-full"
                  title={email}
                >
                  {email}
                </p>
              ) : (
                <p
                  className="text-[11px] text-slate-400 font-mono truncate block w-full"
                  title={item.user_id}
                >
                  ID: {item.user_id.slice(-6)}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "title",
      dataIndex: "title",
      title: "Bài luyện tập",
      sortable: true,
      width: 240,
      minWidth: 180,
      render: (item) => <TableTextCell text={item.title || "Bài luyện tập"} />,
    },
    {
      key: "type",
      dataIndex: "exercise_type",
      title: "Loại bài",
      sortable: true,
      width: 120,
      align: "center",
      render: (item) => {
        const label =
          practiceExerciseLabels[item.exercise_type || ""] ||
          item.exercise_type ||
          "—";
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 whitespace-nowrap">
            {label}
          </span>
        );
      },
    },
    {
      key: "ai_score",
      dataIndex: "ai_score",
      title: "Điểm AI gốc",
      sortable: true,
      width: 90,
      align: "center",
      render: (item) => (
        <span className="font-bold font-mono text-xs text-indigo-600 dark:text-indigo-400">
          {practiceScoreLabel(item, true)}
        </span>
      ),
    },
    {
      key: "teacher_assessment",
      title: "Giáo viên chấm",
      width: 190,
      align: "center",
      render: (item) => <PracticeTeacherAssessmentCell item={item} />,
    },
    {
      key: "score",
      dataIndex: "final_score",
      title: "Điểm hiện tại",
      sortable: true,
      width: 100,
      align: "center",
      render: (item) => (
        <span className="font-bold font-mono text-xs text-slate-900 dark:text-slate-100">
          {practiceScoreLabel(item)}
        </span>
      ),
    },
    {
      key: "status",
      dataIndex: "status",
      title: "Trạng thái",
      sortable: true,
      width: 190,
      align: "center",
      render: (item) => {
        if (
          item.grading_claims?.some(
            (c) => Date.parse(c.lease_until) > Date.now()
          )
        )
          return <GradingClaimBadge claims={item.grading_claims} />;
        if (item.record_type === "GRADING_REQUEST") {
          const isFailed = item.status === "FAILED";
          return (
            <Tooltip title={item.error}>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isFailed
                    ? "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800"
                    : "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800"
                }`}
              >
                {isFailed ? "Chấm lỗi" : "Đang chấm"}
              </span>
            </Tooltip>
          );
        }
        if (item.review?.status === "CLAIMED")
          return (
            <span className="text-xs text-indigo-700">
              Đang chấm: {item.review.claimed_name || item.review.claimed_by}
            </span>
          );
        if (item.review?.status === "REQUESTED") {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 whitespace-nowrap">
              <Clock className="w-3 h-3 text-amber-500" />
              <span>Yêu cầu phúc khảo</span>
            </span>
          );
        }
        if (item.review?.status === "RESOLVED") {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              <span>Đã kiểm tra</span>
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
            <Sparkles className="w-3 h-3 text-indigo-500" />
            <span>AI đã chấm</span>
          </span>
        );
      },
    },
    {
      key: "submitted_at",
      dataIndex: "created_at",
      title: "Nộp bài",
      sortable: true,
      width: 140,
      align: "center",
      render: (item) => (
        <span className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap font-mono">
          {practiceDateLabel(item.submitted_at)}
        </span>
      ),
    },
    {
      key: "reviewed_at",
      dataIndex: "reviewed_at",
      title: "Đã kiểm tra lúc",
      sortable: true,
      width: 140,
      align: "center",
      render: (item) => (
        <span className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap font-mono">
          {practiceDateLabel(item.review?.reviewed_at)}
        </span>
      ),
    },
    {
      key: "actions",
      title: "Thao tác",
      width: 150,
      align: "center",
      fixed: false,
      render: (item) => {
        const isReadOnly = Boolean(item.read_only) || !canGrade;
        if (item.record_type === "GRADING_REQUEST") {
          return (
            <div className="flex flex-wrap gap-2">
              {canOpenDetail && (
                <Button
                  size="small"
                  onClick={() => {
                    if (onOpenReview) onOpenReview(item.id);
                    else
                      navigate(
                        `/submissions/practice/${skill.toLowerCase()}/${
                          item.id
                        }${isReadOnly ? "?viewOnly=1" : ""}`
                      );
                  }}
                >
                  {isReadOnly ? "Chỉ xem bài" : "Xem / Chấm thủ công"}
                </Button>
              )}
              {isAdmin && (
                <Button
                  size="small"
                  type="primary"
                  ghost
                  loading={retry.isPending && retry.variables === item.id}
                  disabled={retry.isPending || item.read_only}
                  onClick={() => retry.mutate(item.id)}
                  className="rounded-xl text-xs font-semibold whitespace-nowrap"
                >
                  Thử chấm lại
                </Button>
              )}
            </div>
          );
        }
        if (!canOpenDetail)
          return <span className="text-xs text-slate-400">—</span>;
        return (
          <Button
            size="small"
            type="primary"
            ghost
            onClick={() => {
              if (onOpenReview) onOpenReview(item.id);
              else
                navigate(
                  `/submissions/practice/${skill.toLowerCase()}/${item.id}${
                    isReadOnly ? "?viewOnly=1" : ""
                  }`
                );
            }}
            className="rounded-xl text-xs font-semibold whitespace-nowrap px-3"
          >
            {isReadOnly ? "Chỉ xem bài" : "Xem và chấm bài"}
          </Button>
        );
      },
    },
  ];

  const reset = () => {
    setStatus("ALL");
    setStandard("ALL");
    setSearch("");
    setDateRange(null);
    setPage(1);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <FileCheck2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Chấm điểm & Phúc khảo — Luyện tập{" "}
              {skill === "SPEAKING" ? "Speaking" : "Writing"}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Xem bài làm, đối chiếu điểm AI và xử lý yêu cầu phúc khảo. Yêu cầu
              chưa giải quyết được ưu tiên theo thời gian gửi.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            void query.refetch();
          }}
          disabled={query.isFetching}
          className="flex items-center gap-2 h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shadow-2xs shrink-0 disabled:opacity-60"
        >
          <RotateCcw
            className={`w-3.5 h-3.5 ${
              query.isFetching ? "animate-spin text-indigo-500" : ""
            }`}
          />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Bài Phù Hợp Bộ Lọc"
          value={
            query.data?.total != null
              ? query.data.total.toLocaleString("vi-VN")
              : "—"
          }
          subtitle="Tổng số bài làm theo tiêu chí đang lọc"
          icon={FileCheck2}
          color="indigo"
          trend={
            query.data?.total != null && query.data.total > 0
              ? `${query.data.total}`
              : undefined
          }
          trendType="neutral"
          loading={query.isFetching && !query.data}
        />
        <StatCard
          title="Yêu Cầu Phúc Khảo"
          value={
            query.data?.pending != null
              ? query.data.pending.toLocaleString("vi-VN")
              : "—"
          }
          subtitle="Học viên gửi yêu cầu giáo viên chấm lại"
          icon={Clock}
          color="amber"
          trend={
            query.data?.pending != null && query.data.pending > 0
              ? `${query.data.pending}`
              : undefined
          }
          trendType={query.data?.pending ? "down" : "neutral"}
          loading={query.isFetching && !query.data}
        />
        <StatCard
          title="Đã Kiểm Tra"
          value={
            query.data?.reviewed != null
              ? query.data.reviewed.toLocaleString("vi-VN")
              : "—"
          }
          subtitle="Bài làm đã hoàn tất đánh giá và cập nhật điểm"
          icon={CheckCircle2}
          color="emerald"
          trend={
            query.data?.total && query.data.total > 0
              ? `${Math.round(
                  ((query.data.reviewed || 0) / query.data.total) * 100
                )}%`
              : undefined
          }
          trendType="up"
          loading={query.isFetching && !query.data}
        />
      </div>

      <DataTable<PracticeSubmission>
        data={displayItems}
        columns={columns}
        rowKey={(item) => item.id}
        isLoading={query.isLoading}
        error={query.error}
        retry={() => query.refetch()}
        emptyText="Không có bài luyện tập phù hợp bộ lọc."
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Tìm email, mã học viên hoặc tên bài..."
        filterSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-56">
              <CustomSelect
                value={status}
                onChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: "Tất cả bài có điểm" },
                  { value: "REQUESTED", label: "Yêu cầu phúc khảo" },
                  { value: "RESOLVED", label: "Đã kiểm tra" },
                  { value: "NONE", label: "Chưa kiểm tra" },
                  ...(isAdmin
                    ? [{ value: "FAILED", label: "Bài chưa chấm xong / lỗi" }]
                    : []),
                ]}
              />
            </div>
            <div className="w-48">
              <CustomSelect
                value={standard}
                disabled={status === "FAILED"}
                onChange={(value) => {
                  setStandard(value);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: "Tất cả thang điểm" },
                  { value: "PRACTICAL", label: "Thực hành /100" },
                  { value: "TOEIC", label: "TOEIC" },
                ]}
              />
            </div>
            <div className="w-64 sm:w-72">
              <RangePicker
                value={dateRange}
                onChange={(dates) => {
                  setDateRange(dates);
                  setPage(1);
                }}
                format="DD/MM/YYYY"
                placeholder={["Từ ngày", "Đến ngày"]}
                allowClear
                className="w-full rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs h-9 shadow-2xs"
              />
            </div>
          </div>
        }
        onResetFilters={reset}
        pagination={{
          currentPage: page,
          pageSize,
          totalItems: query.data?.total || 0,
          onPageChange: setPage,
          onPageSizeChange: (value) => {
            setPageSize(value);
            setPage(1);
          },
        }}
      />
    </div>
  );
}
