from flask import Flask, request, jsonify, session
from flask_cors import CORS
from database import Database
import json
from datetime import datetime

app = Flask(__name__)
app.secret_key = 'your-secret-key-here'  # يجب تغييرها في الإنتاج
CORS(app)  # للسماح بطلبات AJAX من المتصفح

# إنشاء مثيل من قاعدة البيانات
db = Database()

# دوال مساعدة
def success_response(data=None, message=None):
    response = {'success': True}
    if data:
        response['data'] = data
    if message:
        response['message'] = message
    return jsonify(response)

def error_response(message, status_code=400):
    return jsonify({'success': False, 'error': message}), status_code

# API endpoints للعملاء
@app.route('/api/customers/register', methods=['POST'])
def register_customer():
    """تسجيل عميل جديد"""
    try:
        data = request.get_json()
        
        # التحقق من البيانات المطلوبة
        required_fields = ['name', 'email', 'phone', 'password']
        for field in required_fields:
            if not data.get(field):
                return error_response(f'حقل {field} مطلوب')
        
        result = db.create_customer(
            name=data['name'],
            email=data['email'],
            phone=data['phone'],
            password=data['password'],
            address=data.get('address')
        )
        
        if result['success']:
            return success_response(
                data={'customer_id': result['customer_id']},
                message='تم إنشاء الحساب بنجاح'
            )
        else:
            return error_response(result['error'])
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

@app.route('/api/customers/login', methods=['POST'])
def login_customer():
    """تسجيل دخول العميل"""
    try:
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return error_response('البريد الإلكتروني وكلمة المرور مطلوبان')
        
        result = db.authenticate_customer(data['email'], data['password'])
        
        if result['success']:
            session['customer_id'] = result['customer']['id']
            session['customer_name'] = result['customer']['name']
            return success_response(
                data=result['customer'],
                message='تم تسجيل الدخول بنجاح'
            )
        else:
            return error_response(result['error'])
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

@app.route('/api/customers/logout', methods=['POST'])
def logout_customer():
    """تسجيل خروج العميل"""
    session.clear()
    return success_response(message='تم تسجيل الخروج بنجاح')

@app.route('/api/customers/profile', methods=['GET'])
def get_customer_profile():
    """الحصول على ملف العميل الشخصي"""
    if 'customer_id' not in session:
        return error_response('يجب تسجيل الدخول أولاً', 401)
    
    customer = db.get_customer(session['customer_id'])
    if customer:
        return success_response(data=customer)
    else:
        return error_response('العميل غير موجود', 404)

# API endpoints للطلبات
@app.route('/api/orders', methods=['POST'])
def create_order():
    """إنشاء طلب جديد"""
    try:
        data = request.get_json()
        
        # التحقق من البيانات المطلوبة
        required_fields = ['customer_name', 'customer_phone', 'customer_address', 'order_details']
        for field in required_fields:
            if not data.get(field):
                return error_response(f'حقل {field} مطلوب')
        
        customer_id = session.get('customer_id')
        
        result = db.create_order(
            customer_name=data['customer_name'],
            customer_phone=data['customer_phone'],
            customer_address=data['customer_address'],
            order_details=data['order_details'],
            customer_id=customer_id
        )
        
        if result['success']:
            return success_response(
                data={'order_id': result['order_id']},
                message='تم إنشاء الطلب بنجاح'
            )
        else:
            return error_response('فشل في إنشاء الطلب')
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

@app.route('/api/orders', methods=['GET'])
def get_orders():
    """الحصول على الطلبات"""
    try:
        # معاملات الاستعلام
        customer_id = request.args.get('customer_id')
        status = request.args.get('status')
        limit = request.args.get('limit', type=int)
        
        # إذا كان العميل مسجل دخول، عرض طلباته فقط
        if 'customer_id' in session and not customer_id:
            customer_id = session['customer_id']
        
        orders = db.get_orders(customer_id=customer_id, status=status, limit=limit)
        return success_response(data=orders)
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

@app.route('/api/orders/<int:order_id>/status', methods=['PUT'])
def update_order_status(order_id):
    """تحديث حالة الطلب"""
    try:
        data = request.get_json()
        
        if not data.get('status'):
            return error_response('حالة الطلب مطلوبة')
        
        delivery_person_id = data.get('delivery_person_id')
        
        result = db.update_order_status(order_id, data['status'], delivery_person_id)
        
        if result['success']:
            return success_response(message='تم تحديث حالة الطلب بنجاح')
        else:
            return error_response('فشل في تحديث حالة الطلب')
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

# API endpoints للموصلين
@app.route('/api/delivery-persons', methods=['POST'])
def create_delivery_person():
    """إضافة موصل جديد"""
    try:
        data = request.get_json()
        
        # التحقق من البيانات المطلوبة
        required_fields = ['name', 'phone']
        for field in required_fields:
            if not data.get(field):
                return error_response(f'حقل {field} مطلوب')
        
        result = db.create_delivery_person(
            name=data['name'],
            phone=data['phone'],
            email=data.get('email'),
            vehicle_type=data.get('vehicle_type'),
            license_number=data.get('license_number')
        )
        
        if result['success']:
            return success_response(
                data={'delivery_person_id': result['delivery_person_id']},
                message='تم إضافة الموصل بنجاح'
            )
        else:
            return error_response(result['error'])
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

@app.route('/api/delivery-persons', methods=['GET'])
def get_delivery_persons():
    """الحصول على قائمة الموصلين"""
    try:
        status = request.args.get('status')
        delivery_persons = db.get_delivery_persons(status=status)
        return success_response(data=delivery_persons)
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

@app.route('/api/delivery-persons/<int:delivery_person_id>/status', methods=['PUT'])
def update_delivery_person_status(delivery_person_id):
    """تحديث حالة الموصل"""
    try:
        data = request.get_json()
        
        if not data.get('status'):
            return error_response('حالة الموصل مطلوبة')
        
        result = db.update_delivery_person_status(delivery_person_id, data['status'])
        
        if result['success']:
            return success_response(message='تم تحديث حالة الموصل بنجاح')
        else:
            return error_response('فشل في تحديث حالة الموصل')
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

# API endpoints للمديرين
@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    """تسجيل دخول المدير"""
    try:
        data = request.get_json()
        
        if not data.get('username') or not data.get('password'):
            return error_response('اسم المستخدم وكلمة المرور مطلوبان')
        
        result = db.authenticate_admin(data['username'], data['password'])
        
        if result['success']:
            session['admin_id'] = result['admin']['id']
            session['admin_username'] = result['admin']['username']
            session['admin_role'] = result['admin']['role']
            return success_response(
                data=result['admin'],
                message='تم تسجيل دخول المدير بنجاح'
            )
        else:
            return error_response(result['error'])
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

@app.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    """تسجيل خروج المدير"""
    session.clear()
    return success_response(message='تم تسجيل خروج المدير بنجاح')

@app.route('/api/admin/statistics', methods=['GET'])
def get_statistics():
    """الحصول على إحصائيات النظام"""
    if 'admin_id' not in session:
        return error_response('يجب تسجيل دخول المدير أولاً', 401)
    
    try:
        stats = db.get_statistics()
        return success_response(data=stats)
    
    except Exception as e:
        return error_response('حدث خطأ في الخادم')

# API endpoints عامة
@app.route('/api/health', methods=['GET'])
def health_check():
    """فحص حالة الخادم"""
    return success_response(data={'status': 'healthy', 'timestamp': datetime.now().isoformat()})

@app.route('/api/session', methods=['GET'])
def get_session_info():
    """الحصول على معلومات الجلسة"""
    session_data = {
        'logged_in': 'customer_id' in session or 'admin_id' in session,
        'user_type': None,
        'user_info': None
    }
    
    if 'customer_id' in session:
        session_data['user_type'] = 'customer'
        session_data['user_info'] = {
            'id': session['customer_id'],
            'name': session.get('customer_name')
        }
    elif 'admin_id' in session:
        session_data['user_type'] = 'admin'
        session_data['user_info'] = {
            'id': session['admin_id'],
            'username': session.get('admin_username'),
            'role': session.get('admin_role')
        }
    
    return success_response(data=session_data)

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)