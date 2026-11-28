from django.shortcuts import render, HttpResponse, get_object_or_404
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth import authenticate, login as auth_login, logout as auth_logout
from django.utils import timezone
import json
import pandas as pd
from .models import Applicant, Connection, Status
from datetime import datetime
from django.views.generic import ListView
from django.core.paginator import Paginator
from django.utils.dateparse import parse_date
from django.db.models import Q, Count
from django.db.models.functions import TruncMonth

# Create your views here.
def index(request):
    return render(request , "index.html")

def uploaddata(request):
    try:
        filepath = 'electricity_board_application.csv'
        df = pd.read_csv(filepath, encoding='latin-1')
        df.columns = df.columns.str.strip()

        for index, row in df.iterrows():
            # create or update dont duplicate
            applicant, created = Applicant.objects.get_or_create(
                Applicant_Name=row.get('Applicant_Name', row.get('Applicant')),
                Gender=row['Gender'],
                District=row['District'],
                State=row['State'],
                Pincode=row['Pincode'],
                Ownership=row['Ownership'],
                GovtID_Type=row['GovtID_Type'],
                ID_Number=row['ID_Number'],
                Category=row['Category']
            )

            # create or get the status object
            status, created = Status.objects.get_or_create(Status_Name=row['Status'])

            # Date of Application
            date_app_val = str(row['Date_of_Application']).strip()
            try:
                Date_of_Application = datetime.strptime(date_app_val, "%d-%m-%Y").strftime("%Y-%m-%d")
            except ValueError:
                Date_of_Application = datetime.strptime(date_app_val, "%Y-%m-%d").strftime("%Y-%m-%d")

            # Date of Approval
            Date_of_Approval = None
            if not pd.isna(row['Date_of_Approval']) and str(row['Date_of_Approval']).strip():
                date_appr_val = str(row['Date_of_Approval']).strip()
                try:
                    Date_of_Approval = datetime.strptime(date_appr_val, "%d-%m-%Y").strftime("%Y-%m-%d")
                except ValueError:
                    Date_of_Approval = datetime.strptime(date_appr_val, "%Y-%m-%d").strftime("%Y-%m-%d")

            # Modified Date
            date_mod_val = str(row['Modified_Date']).strip()
            try:
                Modified_Date = datetime.strptime(date_mod_val, "%d-%m-%Y").strftime("%Y-%m-%d")
            except ValueError:
                Modified_Date = datetime.strptime(date_mod_val, "%Y-%m-%d").strftime("%Y-%m-%d")

            # Connection object
            Connection.objects.get_or_create(
                Applicant=applicant,
                Load_Applied=row['Load_Applied'],
                Date_of_Application=Date_of_Application,
                Date_of_Approval=Date_of_Approval,
                Modified_Date=Modified_Date,
                Status=status,
                Reviewer_ID=row['Reviewer_ID'],
                Reviewer_Name=row['Reviewer_Name'],
                Reviewer_Comments=row['Reviewer_Comments']
            )

        return HttpResponse("File data is uploaded or Updated successfully")

    except Exception as e:
        return HttpResponse(f"An error occurred while uploading data: {str(e)}", status=500)

class ConnectionListView(ListView):
    model = Connection
    context_object_name = 'connections'
    paginate_by = 100

    def get_queryset(self):
        queryset = super().get_queryset()
        # Retrieve search query from the request
        search_query = self.request.GET.get('search')

        # Retrieve date range parameters
        start_date_param = self.request.GET.get('start_date')
        end_date_param = self.request.GET.get('end_date')

        # Parse date range parameters if provided
        start_date = parse_date(start_date_param) if start_date_param else None
        end_date = parse_date(end_date_param) if end_date_param else None

        # Filter by search query if provided
        if search_query:
            queryset = queryset.filter(
                Q(Applicant__Applicant_Name__icontains=search_query) |
                Q(Applicant__District__icontains=search_query) |
                Q(Applicant__State__icontains=search_query) |
                Q(Applicant__ID_Number__icontains=search_query) |
                Q(Applicant__GovtID_Type__icontains=search_query) |
                Q(Applicant__Category__icontains=search_query) |
                Q(Status__Status_Name__icontains=search_query) |
                Q(Reviewer_ID__icontains=search_query) |
                Q(Reviewer_Name__icontains=search_query) |
                Q(Reviewer_Comments__icontains=search_query)
            )

        # Filter by date range if provided
        if start_date and end_date:
            queryset = queryset.filter(Date_of_Application__range=[start_date, end_date])
        elif start_date:
            queryset = queryset.filter(Date_of_Application__gte=start_date)
        elif end_date:
            queryset = queryset.filter(Date_of_Application__lte=end_date)

        return queryset

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['search_query'] = self.request.GET.get('search')
        context['start_date'] = self.request.GET.get('start_date')
        context['end_date'] = self.request.GET.get('end_date')
        return context

    def render_to_response(self, context, **response_kwargs):
        connections = context.get('connections') or context.get('object_list') or []
        serialized_data = [
            {
                'id': conn.id,
                'Load_Applied': conn.Load_Applied,
                'Date_of_Application': conn.Date_of_Application.strftime('%Y-%m-%d') if conn.Date_of_Application else None,
                'Date_of_Approval': conn.Date_of_Approval.strftime('%Y-%m-%d') if conn.Date_of_Approval else None,
                'Modified_Date': conn.Modified_Date.strftime('%Y-%m-%d') if conn.Modified_Date else None,
                'Status': conn.Status.Status_Name if conn.Status else None,
                'Applicant': {
                    'Applicant_Name': conn.Applicant.Applicant_Name if conn.Applicant else None,
                    'Gender': conn.Applicant.Gender if conn.Applicant else None,
                    'District': conn.Applicant.District if conn.Applicant else None,
                    'State': conn.Applicant.State if conn.Applicant else None,
                    'Pincode': conn.Applicant.Pincode if conn.Applicant else None,
                    'Ownership': conn.Applicant.Ownership if conn.Applicant else None,
                    'GovtID_Type': conn.Applicant.GovtID_Type if conn.Applicant else None,
                    'ID_Number': conn.Applicant.ID_Number if conn.Applicant else None,
                    'Category': conn.Applicant.Category if conn.Applicant else None,
                },
                'Reviewer_ID': conn.Reviewer_ID,
                'Reviewer_Name': conn.Reviewer_Name,
                'Reviewer_Comments': conn.Reviewer_Comments,
            }
            for conn in connections
        ]

        paginator = context.get('paginator')
        page_obj = context.get('page_obj')

        response_data = {
            'connections': serialized_data,
            'search_query': context.get('search_query'),
            'start_date': context.get('start_date'),
            'end_date': context.get('end_date'),
            'current_page': page_obj.number if page_obj else 1,
            'total_pages': paginator.num_pages if paginator else 1,
            'total_records': paginator.count if paginator else len(serialized_data),
        }
        return JsonResponse(response_data, safe=False)


@csrf_exempt
def update_applicant(request, id):
    try:
        connection = Connection.objects.select_related('Applicant', 'Status').get(id=id)
    except Connection.DoesNotExist:
        return JsonResponse({'error': f'Connection with ID {id} not found'}, status=404)

    if request.method == 'GET':
        applicant_info = {
            'Applicant_Name': connection.Applicant.Applicant_Name if connection.Applicant else '',
            'Gender': connection.Applicant.Gender if connection.Applicant else '',
            'District': connection.Applicant.District if connection.Applicant else '',
            'State': connection.Applicant.State if connection.Applicant else '',
            'Pincode': connection.Applicant.Pincode if connection.Applicant else '',
            'Ownership': connection.Applicant.Ownership if connection.Applicant else '',
            'GovtID_Type': connection.Applicant.GovtID_Type if connection.Applicant else '',
            'ID_Number': connection.Applicant.ID_Number if connection.Applicant else '',
            'Category': connection.Applicant.Category if connection.Applicant else '',
        } if connection.Applicant else {}

        connection_info = {
            'id': connection.id,
            'Applicant': connection.Applicant.Applicant_Name if connection.Applicant else '',
            'Load_Applied': connection.Load_Applied,
            'Date_of_Application': connection.Date_of_Application.strftime('%Y-%m-%d') if connection.Date_of_Application else '',
            'Date_of_Approval': connection.Date_of_Approval.strftime('%Y-%m-%d') if connection.Date_of_Approval else '',
            'Modified_Date': connection.Modified_Date.strftime('%Y-%m-%d') if connection.Modified_Date else '',
            'Status': connection.Status.Status_Name if connection.Status else '',
            'Reviewer_ID': connection.Reviewer_ID or '',
            'Reviewer_Name': connection.Reviewer_Name or '',
            'Reviewer_Comments': connection.Reviewer_Comments or '',
        }

        data = {
            **connection_info,
            'applicant': applicant_info,
            'Applicant': applicant_info,
            'connection': connection_info,
        }
        return JsonResponse(data, safe=False)

    elif request.method in ['POST', 'PUT', 'PATCH']:
        try:
            if request.body:
                body_data = json.loads(request.body.decode('utf-8'))
            else:
                body_data = request.POST.dict()
        except json.JSONDecodeError:
            body_data = request.POST.dict()

        conn_data = body_data.get('connection') if isinstance(body_data.get('connection'), dict) else body_data

        # Update Connection fields
        if 'Load_Applied' in conn_data and conn_data['Load_Applied'] != '':
            connection.Load_Applied = int(conn_data['Load_Applied'])
        if 'Reviewer_ID' in conn_data:
            connection.Reviewer_ID = conn_data['Reviewer_ID']
        if 'Reviewer_Name' in conn_data:
            connection.Reviewer_Name = conn_data['Reviewer_Name']
        if 'Reviewer_Comments' in conn_data:
            connection.Reviewer_Comments = conn_data['Reviewer_Comments']

        # Status
        status_name = conn_data.get('Status')
        if status_name:
            status_obj, _ = Status.objects.get_or_create(Status_Name=status_name)
            connection.Status = status_obj
            if status_name in ['Approved', 'Connection Released'] and not connection.Date_of_Approval:
                connection.Date_of_Approval = timezone.now().date()

        if 'Date_of_Approval' in conn_data and conn_data['Date_of_Approval']:
            parsed_approval = parse_date(str(conn_data['Date_of_Approval']))
            if parsed_approval:
                connection.Date_of_Approval = parsed_approval

        # Modified Date
        connection.Modified_Date = timezone.now().date()

        # Update Applicant fields if provided
        applicant_data = body_data.get('applicant') or body_data.get('Applicant')
        if applicant_data and isinstance(applicant_data, dict) and connection.Applicant:
            applicant = connection.Applicant
            for field in ['Applicant_Name', 'Gender', 'District', 'State', 'Pincode', 'Ownership', 'GovtID_Type', 'ID_Number', 'Category']:
                if field in applicant_data:
                    setattr(applicant, field, applicant_data[field])
            applicant.save()
        elif connection.Applicant:
            applicant = connection.Applicant
            for field in ['Applicant_Name', 'Gender', 'District', 'State', 'Pincode', 'Ownership', 'GovtID_Type', 'ID_Number', 'Category']:
                if field in body_data:
                    setattr(applicant, field, body_data[field])
            applicant.save()

        connection.save()

        return JsonResponse({'message': 'Applicant Updated Successfully.', 'id': connection.id}, status=200)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


def connectionvisualization(request):
    connection_requests = (
        Connection.objects.all()
        .values('Date_of_Application__year', 'Date_of_Application__month')
        .annotate(total_requests=Count('id'))
        .order_by('Date_of_Application__year', 'Date_of_Application__month')
    )
    labels = [
        f"{x['Date_of_Application__year']}-{x['Date_of_Application__month']}"
        for x in connection_requests
        if x.get('Date_of_Application__year') and x.get('Date_of_Application__month')
    ]
    total_requests = [
        x['total_requests']
        for x in connection_requests
        if x.get('Date_of_Application__year') and x.get('Date_of_Application__month')
    ]

    context = {
        'labels': labels,
        'total_requests': total_requests,
    }

    return render(request, 'connectionvisualization.html', context)


def connectionrequestdata(request):
    selected_status = request.GET.get('status', '').strip()
    if selected_status and selected_status.lower() != 'all':
        filtered_connections = Connection.objects.filter(Status__Status_Name__iexact=selected_status)
    else:
        filtered_connections = Connection.objects.all()

    data = (
        filtered_connections
        .annotate(month=TruncMonth('Date_of_Application'))
        .values('month')
        .annotate(total_requests=Count('id'))
        .order_by('month')
    )
    labels = [entry['month'].strftime('%B %Y') for entry in data if entry.get('month')]
    total_requests = [entry['total_requests'] for entry in data if entry.get('month')]
    
    # Calculate status counts across the entire dataset for quick reference
    status_summary = (
        Connection.objects.values('Status__Status_Name')
        .annotate(count=Count('id'))
        .order_by('Status__Status_Name')
    )
    status_counts = {item['Status__Status_Name']: item['count'] for item in status_summary if item.get('Status__Status_Name')}

    return JsonResponse({
        'labels': labels,
        'total_requests': total_requests,
        'status_counts': status_counts,
        'total_count': sum(total_requests),
        'selected_status': selected_status or 'All'
    })


@csrf_exempt
def handleLogin(request):
    user_obj = getattr(request, 'user', None)
    if request.method == 'GET':
        if user_obj and user_obj.is_authenticated:
            return JsonResponse({
                'is_authenticated': True,
                'user': {
                    'id': user_obj.id,
                    'username': user_obj.username,
                    'email': user_obj.email,
                    'first_name': user_obj.first_name,
                    'last_name': user_obj.last_name,
                    'is_staff': user_obj.is_staff,
                    'is_superuser': user_obj.is_superuser,
                }
            })
        return JsonResponse({'is_authenticated': False})

    elif request.method == 'POST':
        try:
            if request.body:
                data = json.loads(request.body.decode('utf-8'))
            else:
                data = request.POST.dict()
        except Exception:
            data = request.POST.dict()

        username = data.get('username', '').strip()
        password = data.get('password', '').strip()

        if not username or not password:
            return JsonResponse({'error': 'Please enter both username and password.'}, status=400)

        user = authenticate(request, username=username, password=password)

        if user is not None:
            if user.is_active:
                auth_login(request, user)
                return JsonResponse({
                    'success': True,
                    'message': 'Login successful!',
                    'user': {
                        'id': user.id,
                        'username': user.username,
                        'email': user.email,
                        'first_name': user.first_name,
                        'last_name': user.last_name,
                        'is_staff': user.is_staff,
                        'is_superuser': user.is_superuser,
                    }
                }, status=200)
            else:
                return JsonResponse({'error': 'Account is disabled. Please contact administrator.'}, status=403)
        else:
            return JsonResponse({'error': 'Invalid username or password. Please try again.'}, status=401)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
def handleLogout(request):
    if request.method in ['POST', 'GET']:
        if hasattr(request, 'session'):
            auth_logout(request)
        return JsonResponse({'success': True, 'message': 'Logged out successfully.'}, status=200)
    return JsonResponse({'error': 'Method not allowed'}, status=405)


