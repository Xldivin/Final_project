import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText, Download, Calendar, Clock, Mail, FileSpreadsheet, File, Settings, Eye, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { ROLES } from "@/lib/roles";
import { reportService, type Report } from "@/lib/reportService";
import { CenteredLoader } from "@/components/ui/centered-loader";

const getFormatIcon = (format: string) => {
  switch (format) {
    case "pdf":
      return <File className="h-4 w-4 text-destructive" />;
    case "excel":
      return <FileSpreadsheet className="h-4 w-4 text-success" />;
    case "csv":
      return <FileText className="h-4 w-4 text-info" />;
    default:
      return <FileText className="h-4 w-4" />;
  }
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case "completed":
      return <Badge className="bg-success text-success-foreground">Completed</Badge>;
    case "running":
      return <Badge className="bg-info text-info-foreground">Running</Badge>;
    case "failed":
      return <Badge variant="destructive">Failed</Badge>;
    case "pending":
      return <Badge className="bg-warning text-warning-foreground">Pending</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

const formatDate = (value?: string | null) => {
  if (!value) return "Not run";
  return new Date(value).toLocaleDateString();
};

const recipientCount = (report: Report) => report.recipients?.length ?? 0;

const dateRangeOptions = [
  { value: "all", label: "All time" },
  { value: "30d", label: "Last 30 days" },
  { value: "3m", label: "Last 3 months" },
  { value: "6m", label: "Last 6 months" },
  { value: "12m", label: "Last 12 months" },
  { value: "previous_year", label: "Previous year" },
  { value: "custom", label: "Custom range" },
];

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "completed", label: "Completed" },
  { value: "pending", label: "Pending" },
  { value: "running", label: "Running" },
  { value: "failed", label: "Failed" },
];

const formatInputDate = (date: Date) => date.toISOString().slice(0, 10);

const getDateRange = (range: string, customFrom?: string, customTo?: string) => {
  if (range === "all") return {};
  if (range === "custom") return { dateFrom: customFrom || undefined, dateTo: customTo || undefined };

  const date = new Date();
  if (range === "30d") date.setDate(date.getDate() - 30);
  if (range === "3m") date.setMonth(date.getMonth() - 3);
  if (range === "6m") date.setMonth(date.getMonth() - 6);
  if (range === "12m") date.setFullYear(date.getFullYear() - 1);

  if (range === "previous_year") {
    const year = new Date().getFullYear() - 1;
    return {
      dateFrom: `${year}-01-01`,
      dateTo: `${year}-12-31`,
    };
  }

  return { dateFrom: formatInputDate(date) };
};

export default function Reports() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [builderType, setBuilderType] = useState<Report["type"]>("inventory");
  const [builderFormat, setBuilderFormat] = useState<Report["format"]>("pdf");
  const [builderName, setBuilderName] = useState("");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [scheduleReport, setScheduleReport] = useState<Report | null>(null);
  const [scheduleValue, setScheduleValue] = useState<Exclude<Report["schedule"], "manual">>("weekly");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [dateRange, setDateRange] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");

  const isAdmin = user?.role_id === ROLES.ADMIN;
  const canScheduleReports = isAdmin;

  const reportsQuery = useQuery({
    queryKey: ["reports", dateRange, customDateFrom, customDateTo, statusFilter],
    queryFn: () => reportService.list({ ...getDateRange(dateRange, customDateFrom, customDateTo), status: statusFilter, perPage: 20 }),
  });

  const scheduledQuery = useQuery({
    queryKey: ["scheduled-reports"],
    queryFn: reportService.scheduled,
    enabled: canScheduleReports,
  });

  const generateMutation = useMutation({
    mutationFn: ({ type, name, format }: { type: Report["type"]; name?: string; format?: Report["format"] }) => reportService.generate(type, name, format),
    onSuccess: () => {
      toast.success("Report generated");
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: () => toast.error("Failed to generate report"),
  });

  const scheduleMutation = useMutation({
    mutationFn: ({ report, schedule }: { report: Report; schedule: Exclude<Report["schedule"], "manual"> }) => reportService.schedule(report.id, schedule),
    onSuccess: () => {
      toast.success("Report scheduled");
      setScheduleReport(null);
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["scheduled-reports"] });
    },
    onError: () => toast.error("Failed to schedule report"),
  });

  const deleteMutation = useMutation({
    mutationFn: reportService.remove,
    onSuccess: () => {
      toast.success("Report deleted");
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["scheduled-reports"] });
    },
    onError: () => toast.error("Failed to delete report"),
  });

  const reports = reportsQuery.data?.data ?? [];
  const scheduledReports = scheduledQuery.data ?? [];

  const filteredReports = useMemo(() => {
    const searchText = search.toLowerCase();
    return reports.filter((report) => report.name.toLowerCase().includes(searchText) || report.type.toLowerCase().includes(searchText));
  }, [reports, search]);

  const completedCount = reports.filter((report) => report.status === "completed").length;
  const scheduledCount = reports.filter((report) => report.schedule !== "manual").length;
  const emailsSent = reports.reduce((total, report) => total + recipientCount(report), 0);

  const handleBuilderGenerate = () => {
    generateMutation.mutate({ type: builderType, name: builderName || `${builderType} custom report`, format: builderFormat });
  };

  const handleDownload = async (report: Report) => {
    const blob = await reportService.download(report.id);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const extension = report.format === "excel" ? "xlsx" : report.format;
    link.href = url;
    link.download = `${report.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    queryClient.invalidateQueries({ queryKey: ["user-activity"] });
    toast.success("Report downloaded");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reporting Module</h1>
          <p className="text-muted-foreground">Generate, schedule, and manage backend reports</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{reportsQuery.data?.total ?? reports.length}</p>
                <p className="text-sm text-muted-foreground">Total Reports</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
                <Clock className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{scheduledCount}</p>
                <p className="text-sm text-muted-foreground">Scheduled</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-info/10">
                <Mail className="h-6 w-6 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">{emailsSent}</p>
                <p className="text-sm text-muted-foreground">Recipients</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
                <Download className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{completedCount}</p>
                <p className="text-sm text-muted-foreground">Ready Downloads</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="saved" className="space-y-4">
        <TabsList>
          <TabsTrigger value="saved">Saved Reports</TabsTrigger>
          {canScheduleReports && <TabsTrigger value="scheduled">Scheduled</TabsTrigger>}
          {canScheduleReports && <TabsTrigger value="builder">Report Builder</TabsTrigger>}
        </TabsList>

        <TabsContent value="saved" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Generated Reports</CardTitle>
                  <CardDescription>View and generate reports from backend data</CardDescription>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger className="w-full sm:w-44">
                      <Calendar className="mr-2 h-4 w-4" />
                      <SelectValue placeholder="Date range" />
                    </SelectTrigger>
                    <SelectContent>
                      {dateRangeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {dateRange === "custom" && (
                    <>
                      <Input
                        type="date"
                        value={customDateFrom}
                        onChange={(event) => setCustomDateFrom(event.target.value)}
                        className="w-full sm:w-40"
                        aria-label="Report start date"
                      />
                      <Input
                        type="date"
                        value={customDateTo}
                        onChange={(event) => setCustomDateTo(event.target.value)}
                        className="w-full sm:w-40"
                        aria-label="Report end date"
                      />
                    </>
                  )}
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-40">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reports..." className="w-full sm:w-64" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {reportsQuery.isLoading ? (
                <CenteredLoader label="Loading reports..." className="min-h-[260px]" />
              ) : filteredReports.length === 0 ? (
                <p className="text-sm text-muted-foreground">No reports found.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Report Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Format</TableHead>
                      <TableHead>Schedule</TableHead>
                      <TableHead>Last Run</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium">{report.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{report.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getFormatIcon(report.format)}
                            <span className="uppercase text-xs">{report.format}</span>
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">{report.schedule}</TableCell>
                        <TableCell>{formatDate(report.last_run)}</TableCell>
                        <TableCell>{getStatusBadge(report.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon" onClick={() => setSelectedReport(report)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" disabled={report.status !== "completed"} onClick={() => handleDownload(report)}>
                              <Download className="h-4 w-4" />
                            </Button>
                            {canScheduleReports && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setScheduleReport(report);
                                  setScheduleValue(report.schedule === "manual" ? "weekly" : report.schedule);
                                }}
                              >
                                <Calendar className="h-4 w-4" />
                              </Button>
                            )}
                            {canScheduleReports && (
                              <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(report.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {canScheduleReports && (
          <TabsContent value="scheduled" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Scheduled Reports</CardTitle>
                <CardDescription>Automated report generation and distribution</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Enabled</TableHead>
                      <TableHead>Report Name</TableHead>
                      <TableHead>Frequency</TableHead>
                      <TableHead>Recipients</TableHead>
                      <TableHead>Next Run</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {scheduledReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <Checkbox checked={report.status !== "failed"} />
                        </TableCell>
                        <TableCell className="font-medium">{report.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">{report.schedule}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            {recipientCount(report)}
                          </div>
                        </TableCell>
                        <TableCell>{formatDate(report.next_run)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setScheduleReport(report);
                                setScheduleValue(report.schedule === "manual" ? "weekly" : report.schedule);
                              }}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(report.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canScheduleReports && (
          <TabsContent value="builder" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Ad-hoc Report Builder</CardTitle>
                <CardDescription>Create custom reports with selected data fields</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Report Type</label>
                    <Select value={builderType} onValueChange={(value) => setBuilderType(value as Report["type"])}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="inventory">Inventory Report</SelectItem>
                        <SelectItem value="sales">Sales Report</SelectItem>
                        <SelectItem value="supplier">Supplier Report</SelectItem>
                        <SelectItem value="forecast">Forecast Report</SelectItem>
                        <SelectItem value="reorder">Reorder Report</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Export Format</label>
                    <Select value={builderFormat} onValueChange={(value) => setBuilderFormat(value as Report["format"])}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pdf">PDF Document</SelectItem>
                        <SelectItem value="excel">Excel Spreadsheet</SelectItem>
                        <SelectItem value="csv">CSV File</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Report Name</label>
                  <Input value={builderName} onChange={(event) => setBuilderName(event.target.value)} placeholder="Enter report name..." />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Columns</label>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                    {["SKU", "Product Name", "Category", "Stock Level", "Value", "Supplier", "Last Updated", "Status"].map((column) => (
                      <div key={column} className="flex items-center gap-2">
                        <Checkbox id={column} defaultChecked={["SKU", "Product Name", "Stock Level", "Value"].includes(column)} />
                        <label htmlFor={column} className="text-sm">{column}</label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleBuilderGenerate}>
                    <FileText className="mr-2 h-4 w-4" />
                    Generate Report
                  </Button>
                  <Button variant="outline" onClick={() => setPreviewOpen(true)}>
                    <Eye className="mr-2 h-4 w-4" />
                    Preview
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={!!selectedReport} onOpenChange={(open) => !open && setSelectedReport(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedReport?.name}</DialogTitle>
            <DialogDescription>Generated report details</DialogDescription>
          </DialogHeader>
          {selectedReport && (
            <div className="grid gap-3 md:grid-cols-2">
              <ReportDetail label="Type" value={selectedReport.type} />
              <ReportDetail label="Format" value={selectedReport.format.toUpperCase()} />
              <ReportDetail label="Status" value={selectedReport.status} />
              <ReportDetail label="Schedule" value={selectedReport.schedule} />
              <ReportDetail label="Last Run" value={formatDate(selectedReport.last_run)} />
              <ReportDetail label="Next Run" value={formatDate(selectedReport.next_run)} />
              <ReportDetail label="Recipients" value={String(recipientCount(selectedReport))} />
              <ReportDetail label="Created" value={formatDate(selectedReport.created_at)} />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report Preview</DialogTitle>
            <DialogDescription>Preview the custom report before generating it.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <ReportDetail label="Name" value={builderName || `${builderType} custom report`} />
            <ReportDetail label="Type" value={builderType} />
            <ReportDetail label="Format" value={builderFormat.toUpperCase()} />
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Included Columns</p>
              <p className="mt-1 text-sm font-medium">SKU, Product Name, Stock Level, Value</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!scheduleReport} onOpenChange={(open) => !open && setScheduleReport(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Report</DialogTitle>
            <DialogDescription>Choose how often {scheduleReport?.name} should run automatically.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label className="text-sm font-medium">Frequency</label>
            <Select value={scheduleValue} onValueChange={(value) => setScheduleValue(value as Exclude<Report["schedule"], "manual">)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleReport(null)}>Cancel</Button>
            <Button
              disabled={!scheduleReport || scheduleMutation.isPending}
              onClick={() => scheduleReport && scheduleMutation.mutate({ report: scheduleReport, schedule: scheduleValue })}
            >
              Schedule Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReportDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium capitalize">{value}</p>
    </div>
  );
}
