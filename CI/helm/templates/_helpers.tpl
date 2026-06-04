{{/* Chart name + release-aware fullname helpers. */}}

{{- define "headcount-approval-process.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "headcount-approval-process.fullname" -}}
{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- $name := default .Chart.Name .Values.nameOverride -}}
{{- if contains $name .Release.Name -}}
{{- .Release.Name | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- end -}}
{{- end -}}

{{- define "headcount-approval-process.postgresName" -}}
{{- printf "%s-postgres" (include "headcount-approval-process.fullname" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "headcount-approval-process.labels" -}}
app.kubernetes.io/name: {{ include "headcount-approval-process.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" }}
{{- end -}}

{{- define "headcount-approval-process.postgresSelectorLabels" -}}
app.kubernetes.io/name: {{ include "headcount-approval-process.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/component: postgres
{{- end -}}

{{- define "headcount-approval-process.appName" -}}
{{- printf "%s-web" (include "headcount-approval-process.fullname" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "headcount-approval-process.appSelectorLabels" -}}
app.kubernetes.io/name: {{ include "headcount-approval-process.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/component: web
{{- end -}}

{{- define "headcount-approval-process.passwordSecretName" -}}
{{- if .Values.db.existingSecret -}}
{{- .Values.db.existingSecret -}}
{{- else -}}
{{- printf "%s-db" (include "headcount-approval-process.fullname" .) -}}
{{- end -}}
{{- end -}}
