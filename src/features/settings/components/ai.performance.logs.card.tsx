// Thẻ hiển thị nhật ký hiệu suất và đối chứng kiểm thử AI trong trang cài đặt quản trị.
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Checkbox, DatePicker, Input, InputNumber, Modal, Table, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import { Download, RefreshCw } from 'lucide-react'
import { api } from '@/services/api.client'
import { CustomSelect } from '@/components/custom.select'
import { performanceCsv, performanceTime, type PerformanceResponse, type PerformanceRow } from '@/features/settings/helpers/ai.performance.logs'
import { tUi, useUiLanguage, uiLocale } from '@/i18n/ui.text'

const today = () => dayjs(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok'}).format(new Date()))
const value = (n?: number | null, digits=2) => n == null ? tUi('Chưa có dữ liệu') : n.toLocaleString(uiLocale(),{maximumFractionDigits:digits})
const seconds = (n?: number | null) => n == null ? '—' : `${value(n/1000)} s`
const names: Record<string,string> = { get AI_REQUEST() { return tUi('Lượt xử lý tại AI service') }, get WORKFLOW() { return tUi('Luồng xử lý bài') }, get GRADING() { return tUi('Chấm bài') }, get EXPLANATION() { return tUi('Giải thích lỗi') }, get RULE_GRADING() { return tUi('Chấm theo đáp án') }, get TEACHER_REVIEW() { return tUi('Giáo viên đối chứng') }, get SUCCESS() { return tUi('Thành công') }, get FAILED() { return tUi('Lỗi') }, get PARTIAL() { return tUi('Chưa hoàn tất') }, get DENIED() { return tUi('Bị từ chối') }, get CANCELLED() { return tUi('Đã hủy') }, get RUNNING() { return tUi('Đang xử lý / chưa có mốc kết thúc') } }
const options = (keys:string[]) => keys.map(k=>({value:k,label:names[k]||k}))
const splitCsv = (raw: string) => raw ? raw.split(',').filter(Boolean) : []
type Filters = { from:string; to:string; scope:string; source_service:string; skill:string; status:string; operation:string; q:string }
export function AiPerformanceLogsCard() {
  useUiLanguage()
  const initial: Filters = {from:today().subtract(6,'day').format('YYYY-MM-DD'),to:today().format('YYYY-MM-DD'),scope:'AI_REQUEST',source_service:'',skill:'',status:'',operation:'',q:''}
  const [draft,setDraft]=useState(initial),[filters,setFilters]=useState(initial),[page,setPage]=useState(1),[pageSize,setPageSize]=useState(20),[exporting,setExporting]=useState(false)
  const [review,setReview]=useState<PerformanceRow|null>(null),[teacherScore,setTeacherScore]=useState<number|null>(null),[independent,setIndependent]=useState(false),[savingReview,setSavingReview]=useState(false)
  const params = (all=false) => new URLSearchParams({...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)),from:`${filters.from}T00:00:00+07:00`,to:`${filters.to}T23:59:59.999+07:00`,page:String(page),page_size:String(pageSize),...(all?{export:'1'}:{})})
  const {data,error,isFetching,refetch}=useQuery({queryKey:['ai-performance',filters,page,pageSize],queryFn:()=>api.get<PerformanceResponse>(`/ai/admin/performance-logs?${params()}`)})
  const download = async (format:'csv'|'json') => {
    setExporting(true)
    try {
      const exported=await api.get<PerformanceResponse>(`/ai/admin/performance-logs?${params(true)}`)
      const content=format==='csv'?performanceCsv(exported):JSON.stringify(exported,null,2)
      const url=URL.createObjectURL(new Blob([content],{type:format==='csv'?'text/csv;charset=utf-8':'application/json'}))
      const a=document.createElement('a');a.href=url;a.download=`AI_evidence_${filters.scope}_${filters.from}_${filters.to}.${format}`;a.click();URL.revokeObjectURL(url)
      if(exported.manifest.truncated) void message.warning(tUi('Bộ lọc vượt 10.000 bản ghi. Hãy chia nhỏ khoảng ngày để xuất đủ dữ liệu.'))
    } catch(e) { void message.error(e instanceof Error?e.message:tUi('Không xuất được dữ liệu')) }
    finally {setExporting(false)}
  }
  const columns: ColumnsType<PerformanceRow>=[
    {title:tUi('Thời điểm (UTC+7)'),dataIndex:'created_at',width:180,render:t=><span className="tabular-nums">{performanceTime(t)}</span>},
    {title:tUi('Nguồn / kỹ năng'),width:180,render:(_,r)=><div><strong>{r.source_service} · {r.skill}</strong><div className="mt-1 text-xs text-slate-500">{names[r.operation]||r.operation}</div></div>},
    {title:tUi('Thời gian đo'),dataIndex:'duration_ms',width:130,render:n=><span className="font-semibold tabular-nums">{seconds(n)}</span>},
    {title:tUi('Model / phiên bản'),width:250,render:(_,r)=><div className="break-all text-xs"><div>{[...new Set(r.stages.filter(s=>s.kind==='COMPLETION').map(s=>s.model).filter(Boolean))].join(', ')|| (r.quality?.cache_hit?tUi('Dùng cache'):r.ai_called?tUi('Xem các công đoạn'):tUi('Không gọi AI'))}</div><div className="mt-1 text-slate-500">{r.quality?.prompt_version||r.quality?.grading_version||'—'}</div></div>},
    {title:tUi('Confidence nhận dạng'),width:165,render:(_,r)=><div className="tabular-nums">{r.quality?.confidence?.asr_mean==null?tUi('Không áp dụng'):`${value(r.quality.confidence.asr_mean*100)}%`}<div className="mt-1 text-xs text-slate-500">{tUi('ASR, không phải độ đúng điểm')}</div></div>},
    {title:tUi('Trạng thái'),width:150,render:(_,r)=><div><Tag color={r.status==='SUCCESS'?'green':r.status==='FAILED'?'red':'orange'}>{names[r.status]||r.status}</Tag>{r.quality?.cache_hit&&<Tag color="blue">Cache</Tag>}</div>},
  ]
  const patch=(key:keyof Filters,v:string)=>setDraft(d=>({...d,[key]:v}))
  const saveReview=async()=>{
    if(!review||teacherScore==null)return
    setSavingReview(true)
    try{await api.post(`/ai/admin/performance-logs/${encodeURIComponent(review.execution_id)}/review`,{teacher_score:teacherScore,independent});void message.success(tUi('Đã lưu cặp điểm đối chứng. Chọn Luồng xử lý bài → Giáo viên đối chứng để xem thống kê.'));setReview(null);void refetch()}
    catch(e){void message.error(e instanceof Error?e.message:tUi('Không lưu được điểm đối chứng'))}
    finally{setSavingReview(false)}
  }
  const s=data?.summary
  return <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900" aria-labelledby="ai-performance-title">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 id="ai-performance-title" className="text-lg font-bold">{tUi('Hiệu suất & kiểm chứng AI')}</h2><p className="mt-1 max-w-3xl text-sm text-slate-500">{tUi('Lọc cùng kỹ năng, phiên bản và phạm vi đo để so sánh; định danh được ẩn danh khi xuất dữ liệu.')}</p></div><div className="flex flex-wrap gap-2"><Button icon={<RefreshCw size={16}/>} loading={isFetching} onClick={()=>void refetch()}>{tUi('Làm mới')}</Button><Button icon={<Download size={16}/>} disabled={!data?.total||!!error} loading={exporting} onClick={()=>void download('csv')}>{tUi('Xuất CSV')}</Button><Button disabled={!data?.total||!!error} loading={exporting} onClick={()=>void download('json')}>{tUi('Bộ minh chứng JSON')}</Button></div></div>
    <form className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" onSubmit={e=>{e.preventDefault();setFilters({...draft,q:draft.q.trim()});setPage(1)}}>
      <label className="flex min-w-0 flex-col gap-1 text-sm">{tUi('Khoảng ngày')}<DatePicker.RangePicker allowClear={false} value={[dayjs(draft.from),dayjs(draft.to)]} format="DD/MM/YYYY" onChange={v=>{if(v?.[0]&&v[1])setDraft(d=>({...d,from:v[0]!.format('YYYY-MM-DD'),to:v[1]!.format('YYYY-MM-DD')}))}}/></label>
      <div className="flex flex-col gap-1 text-sm"><span>{tUi('Phạm vi đo')}</span><CustomSelect<string> size="sm" value={draft.scope} onChange={v=>patch('scope',v)} options={options(['AI_REQUEST','WORKFLOW'])}/></div>
      <div className="flex flex-col gap-1 text-sm"><span>{tUi('Nguồn')}</span><CustomSelect<string[]> mode="multiple" allowClear size="sm" placeholder={tUi('Tất cả nguồn')} value={splitCsv(draft.source_service)} onChange={v=>patch('source_service',v.join(','))} options={options(['PRACTICE','COURSE','EXAM','DIRECT'])}/></div>
      <div className="flex flex-col gap-1 text-sm"><span>{tUi('Kỹ năng')}</span><CustomSelect<string[]> mode="multiple" allowClear size="sm" placeholder={tUi('Tất cả kỹ năng')} value={splitCsv(draft.skill)} onChange={v=>patch('skill',v.join(','))} options={options(['GRAMMAR','WRITING','READING','SPEAKING','LISTENING','MIXED','UNKNOWN'])}/></div>
      <div className="flex flex-col gap-1 text-sm"><span>{tUi('Hoạt động')}</span><CustomSelect<string[]> mode="multiple" allowClear size="sm" placeholder={tUi('Tất cả hoạt động')} value={splitCsv(draft.operation)} onChange={v=>patch('operation',v.join(','))} options={options(['GRADING','EXPLANATION','RULE_GRADING','TEACHER_REVIEW'])}/></div>
      <div className="flex flex-col gap-1 text-sm"><span>{tUi('Trạng thái')}</span><CustomSelect<string[]> mode="multiple" allowClear size="sm" placeholder={tUi('Tất cả trạng thái')} value={splitCsv(draft.status)} onChange={v=>patch('status',v.join(','))} options={options(['RUNNING','SUCCESS','FAILED','PARTIAL','DENIED','CANCELLED'])}/></div>
      <label className="flex min-w-0 flex-col gap-1 text-sm">{tUi('Tìm kiếm phiên bản / bài tập')}<Input value={draft.q} maxLength={200} onChange={e=>patch('q',e.target.value)} placeholder={tUi('Tìm theo phiên bản prompt hoặc từ khóa')}/></label><Button type="primary" htmlType="submit" className="self-end" loading={isFetching}>{tUi('Áp dụng bộ lọc')}</Button>
    </form>
    <p className="mb-4 text-xs leading-5 text-slate-500">{filters.scope==='AI_REQUEST'?tUi('Đo từ khi AI service nhận yêu cầu đến khi có kết quả/kiểm chứng; chưa gồm hàng đợi bài và xử lý tại service nguồn.'):tUi('Đo lượt xử lý tại service nguồn, gồm các bước được chờ hoàn tất; hàng đợi trước khi worker nhận việc và tác vụ chạy nền không nằm trong số đo này.')} {tUi('Thời gian các bước có thể lồng nhau hoặc chạy song song, không cộng để thay tổng thời gian.')}</p>
    {error?<Alert type="error" showIcon title={tUi('Không tải được log hiệu suất')} description={error instanceof Error?error.message:tUi('Vui lòng thử lại.')}/>:<>
      {data?.manifest.truncated&&<div className="mb-4"><Alert type="warning" showIcon title={tUi('Thống kê đang lấy 10.000 bản ghi mới nhất trong bộ lọc')} description={tUi('Chia nhỏ khoảng ngày để có toàn bộ mẫu nghiên cứu.')}/></div>}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-live="polite">{[[tUi('Số lượt đo'),value(s?.n,0)],[tUi('Trung bình / P95'),`${seconds(s?.mean_ms)} / ${seconds(s?.p95_ms)}`],[tUi('Thành công (lượt đã kết thúc)'),s?.success_rate==null?'—':`${value(s.success_rate*100)}%`],[tUi('HTTP gọi / lỗi'),`${value(s?.provider_http_attempts,0)} / ${value(s?.failed_http_attempts,0)}`]].map(([label,n])=><div key={label} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><div className="text-xs text-slate-500">{label}</div><div className="mt-1 text-lg font-semibold tabular-nums">{n}</div></div>)}</div>
      <Table<PerformanceRow> rowKey="execution_id" columns={columns} dataSource={data?.items||[]} loading={isFetching} scroll={{x:1100}} locale={{emptyText:tUi('Chưa có số đo trong bộ lọc. Chạy một bài thật sau khi cập nhật để thu dữ liệu.')}} pagination={{current:page,pageSize,total:data?.total||0,showSizeChanger:true,pageSizeOptions:[10,20,50,100],onChange:(p,size)=>{setPage(size!==pageSize?1:p);setPageSize(size)}}}
        expandable={{expandedRowRender:r=><div className="space-y-4"><dl className="grid gap-3 text-xs sm:grid-cols-2 xl:grid-cols-3">{([
          [tUi('Điểm AI'),r.quality?.score??'—'],
          [tUi('Dạng bài / chuẩn'),`${r.input_metrics?.exercise_type||'—'} / ${r.input_metrics?.grading_standard||'—'}`],
          ['CEFR',r.input_metrics?.level||'—'],
          [tUi('Số từ đầu vào'),value(r.input_metrics?.text_word_count,0)],
          [tUi('Thời lượng Azure đo'),r.quality?.audio_duration_seconds==null?'—':`${value(r.quality.audio_duration_seconds)} s`],
          [tUi('Dung lượng audio'),r.input_metrics?.audio_bytes==null?'—':`${value(r.input_metrics.audio_bytes/1024)} KB`],
          [tUi('Số câu cần giải thích'),value(r.input_metrics?.question_count,0)],
          [tUi('Mức đáp ứng đề'),r.quality?.task_outcome||'—'],
          [tUi('Ảnh đầu vào'),r.quality?.image_input||tUi('Chưa ghi nhận')],
          [tUi('Xác suất điểm AI đúng'),tUi('Chưa hiệu chuẩn, không gán phần trăm')],
          [tUi('ASR thấp nhất'),r.quality?.confidence?.asr_min==null?'—':`${value(r.quality.confidence.asr_min*100)}%`],
          [tUi('Số cảnh báo nhận dạng'),value(r.quality?.confidence?.transcription_warning_count,0)],
          [tUi('Đối chứng giáo viên'),r.quality?.teacher_pair?`AI ${r.quality.teacher_pair.ai_score} / GV ${r.quality.teacher_pair.teacher_score} · ${r.quality.teacher_pair.independent?tUi('Khai báo độc lập'):tUi('Có xem kết quả AI')}`:tUi('Chưa có cặp điểm')],
          [tUi('Mã lỗi'),r.error_code||'—'],
          [tUi('Bước vượt giới hạn lưu'),r.stages_dropped||0],
        ] as Array<[string, string | number]>).map(([k,v])=><div key={k}><dt className="text-slate-500">{k}</dt><dd className="mt-1 break-all">{v}</dd></div>)}</dl>
          {r.scope==='AI_REQUEST'&&r.operation==='GRADING'&&r.status==='SUCCESS'&&r.quality?.score!=null&&<Button onClick={()=>{setReview(r);setTeacherScore(null);setIndependent(false)}}>{tUi('Nhập điểm giáo viên đối chứng')}</Button>}
          <Table rowKey="stage_id" size="small" pagination={false} scroll={{x:750}} dataSource={r.stages} columns={[{title:tUi('Công đoạn'),dataIndex:'name'},{title:tUi('Loại'),dataIndex:'kind'},{title:tUi('Bắt đầu (ms)'),dataIndex:'offset_ms',render:(n:number)=>value(n)},{title:tUi('Thời gian'),dataIndex:'duration_ms',render:seconds},{title:'Model',dataIndex:'model'},{title:tUi('Trạng thái'),dataIndex:'status'},{title:'HTTP',dataIndex:'http_status'},{title:tUi('Lỗi'),dataIndex:'error_code'}]}/></div>}}/>
      <details className="mt-4 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"><summary className="cursor-pointer font-medium">{tUi('Thống kê nghiên cứu và giới hạn diễn giải')}</summary><div className="mt-3 space-y-2 text-xs leading-5 text-slate-500"><p>Median {seconds(s?.median_ms)}{tUi('. Khoảng tin cậy 95% của thời gian trung bình:')} {s?.mean_ci95_ms?`${seconds(s.mean_ci95_ms[0])} – ${seconds(s.mean_ci95_ms[1])}`:tUi('cần ít nhất hai số đo')}{tUi('. Đây là xấp xỉ Student-t, giả định các quan sát độc lập; không phải confidence của điểm AI.')}</p><p>Cache: {value(s?.cache_hits,0)} {tUi('lượt. Token vào/ra:')} {value(s?.input_tokens,0)} / {value(s?.output_tokens,0)}{tUi('. Chi phí LLM ghi nhận:')} {value(s?.cost_usd,6)} {tUi('USD; kiểm tra cờ ước tính trong file JSON. Chi phí Azure nằm ở nhật ký Azure.')}</p><p>{tUi('Cặp giáo viên đã duyệt:')} {value(s?.teacher_agreement.reviewed_pairs,0)}{tUi('; cặp độc lập theo khai báo:')} {value(s?.teacher_agreement.independent_pairs,0)}{tUi('. MAE độc lập:')} {value(s?.teacher_agreement.mae)}; RMSE: {value(s?.teacher_agreement.rmse)}{tUi('; độ lệch AI − giáo viên:')} {value(s?.teacher_agreement.ai_minus_teacher_bias)}{tUi('. Không coi việc giữ điểm AI là kiểm chứng độc lập.')}</p><p>{tUi('Chỉ có dữ liệu phát sinh sau khi triển khai đo. Không suy số đo còn thiếu từ timeout hay từ log cũ. File JSON kèm bộ lọc, cỡ mẫu, thời điểm xuất và từng công đoạn; file CSV xuất toàn bộ mẫu trong giới hạn 10.000 dòng.')}</p></div></details>
    </>}
    <Modal title={tUi('Lưu điểm giáo viên đối chứng')} open={!!review} onCancel={()=>{if(!savingReview)setReview(null)}} onOk={()=>void saveReview()} confirmLoading={savingReview} okText={tUi('Lưu minh chứng')} cancelText={tUi('Hủy')} okButtonProps={{disabled:teacherScore==null}}>
      <div className="space-y-4 py-3"><p className="text-sm text-slate-600">{tUi('Nhập điểm đã được giáo viên chấm trên cùng bài gốc và rubric, chuẩn hóa về thang 0–100. Điểm này bổ sung minh chứng, không đổi kết quả học tập. Mỗi người quản trị lưu một đối chứng cho mỗi lượt AI; minh chứng đã lưu không bị ghi đè.')}</p><label className="flex flex-col gap-2 text-sm">{tUi('Điểm giáo viên (0–100)')}<InputNumber min={0} max={100} precision={2} value={teacherScore} onChange={setTeacherScore} className="w-full"/></label><Checkbox checked={independent} onChange={e=>setIndependent(e.target.checked)}>{tUi('Điểm đã được chấm độc lập trước khi giáo viên xem điểm/nhận xét AI')}</Checkbox><p className="text-xs text-slate-500">{tUi('Đây là khai báo của người nhập dữ liệu. Chỉ đánh dấu khi có quy trình chấm mù hoặc kết quả độc lập được lập trước đó. Duyệt hoặc giữ điểm AI không phải chấm độc lập.')}</p></div>
    </Modal>
  </section>
}
