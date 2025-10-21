/**
 * وحدة التعامل مع API
 * هذا الملف يحتوي على وظائف للتعامل مع واجهة برمجة التطبيقات
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

/**
 * الحصول على توكن المصادقة من localStorage
 * @returns {string|null} توكن المصادقة أو null إذا لم يكن موجوداً
 */
const getAuthToken = () => {
  const token = localStorage.getItem('authToken');
  if (!token) {
    console.log('⚠️ No auth token found in localStorage');
    return null;
  }
  
  // Basic token validation (check if it's a valid JWT format)
  const tokenParts = token.split('.');
  if (tokenParts.length !== 3) {
    console.log('⚠️ Invalid token format, clearing tokens');
    clearTokens();
    return null;
  }
  
  return token;
};

/**
 * الحصول على refresh token من localStorage
 * @returns {string|null} refresh token أو null إذا لم يكن موجوداً
 */
const getRefreshToken = () => {
  return localStorage.getItem('refreshToken');
};

/**
 * حفظ التوكنات في localStorage
 * @param {string} token - التوكن الرئيسي
 * @param {string} refreshToken - refresh token
 */
const saveTokens = (token, refreshToken) => {
  localStorage.setItem('authToken', token);
  if (refreshToken) {
    localStorage.setItem('refreshToken', refreshToken);
  }
};

/**
 * مسح التوكنات من localStorage
 */
const clearTokens = () => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('userData');
  console.log('🧹 Tokens cleared from localStorage');
};

/**
 * التحقق من صحة التوكنات وتنظيفها إذا لزم الأمر
 */
const validateAndCleanTokens = () => {
  const authToken = localStorage.getItem('authToken');
  const refreshToken = localStorage.getItem('refreshToken');
  
  let needsCleanup = false;
  
  // Check if tokens exist and have valid format
  if (authToken) {
    const authParts = authToken.split('.');
    if (authParts.length !== 3) {
      console.log('⚠️ Invalid auth token format detected');
      needsCleanup = true;
    }
  }
  
  if (refreshToken) {
    const refreshParts = refreshToken.split('.');
    if (refreshParts.length !== 3) {
      console.log('⚠️ Invalid refresh token format detected');
      needsCleanup = true;
    }
  }
  
  if (needsCleanup) {
    console.log('🧹 Cleaning up invalid tokens...');
    clearTokens();
    return false;
  }
  
  return true;
};

/**
 * تحديث التوكن تلقائياً
 * @returns {Promise<string|null>} التوكن الجديد أو null إذا فشل التحديث
 */
const refreshAuthToken = async () => {
  try {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      console.log('⚠️ No refresh token available');
      clearTokens();
      return null;
    }

    console.log('🔄 Attempting to refresh token...');
    const response = await fetch(`${API_BASE_URL}/employees/refresh-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(10000), // 10 second timeout for refresh
    });

    if (!response.ok) {
      let errorData;
      try {
        errorData = await response.json();
      } catch (e) {
        errorData = { message: 'خطأ غير معروف' };
      }
      
      console.log('❌ Token refresh failed:', errorData.message);
      clearTokens();
      return null;
    }

    const data = await response.json();
    if (data.status === 'success') {
      const { token: newToken, refreshToken: newRefreshToken, employee } = data.data;
      
      // Save new tokens
      saveTokens(newToken, newRefreshToken);
      
      // Update user data
      const userData = {
        id: employee._id,
        name: employee.name,
        username: employee.username,
        role: employee.role,
        position: employee.position,
        permissions: employee.permissions
      };
      localStorage.setItem('userData', JSON.stringify(userData));
      
      console.log('✅ Token refreshed successfully');
      return newToken;
    }
    
    console.log('❌ Token refresh response invalid');
    clearTokens();
    return null;
  } catch (error) {
    console.error('❌ Error refreshing token:', error);
    clearTokens();
    return null;
  }
};

/**
 * وظيفة مساعدة للتعامل مع طلبات الخادم
 * @param {string} endpoint - نقطة النهاية للطلب
 * @param {Object} options - خيارات الطلب (الطريقة، البيانات، إلخ)
 * @returns {Promise} وعد بنتيجة الطلب
 */
const apiRequest = async (endpoint, options = {}) => {
  try {
    const url = `${API_BASE_URL}${endpoint}`;
    console.log(`[API Request] ${options.method || 'GET'} ${url}`);
    
    if (options.body && typeof options.body === 'object') {
      console.log('[API Request] Body:', JSON.stringify(options.body, null, 2));
      options.body = JSON.stringify(options.body);
    }
    
    // Validate and clean tokens before making request
    if (endpoint !== '/employees/login') {
      validateAndCleanTokens();
    }
    
    // إضافة توكن المصادقة إذا كان متوفراً
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    let token = getAuthToken();
    console.log('🔐 API Request - Token exists:', !!token);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      console.log('🔐 API Request - Authorization header set');
    } else {
      console.log('⚠️ API Request - No token found, request will fail');
    }
    
    // Check server connectivity for non-login requests
    if (endpoint !== '/employees/login' && endpoint !== '/employees/refresh-token') {
      const isServerAvailable = await checkServerConnection();
      if (!isServerAvailable) {
        throw {
          status: 0,
          message: 'الخادم غير متاح. يرجى التحقق من اتصال الإنترنت أو إعادة تشغيل الخادم.',
          originalError: new Error('Server unavailable')
        };
      }
    }
    
    const response = await fetch(url, {
      headers,
      ...options,
      // Add timeout and SSL configuration
      signal: AbortSignal.timeout(30000), // 30 second timeout
    });
    
    // التعامل مع الاستجابات غير الناجحة
    if (!response.ok) {
      // محاولة الحصول على تفاصيل الخطأ من الخادم
      let errorData;
      try {
        errorData = await response.json();
      } catch (e) {
        errorData = { message: 'خطأ غير معروف' };
      }
      
      // Handle token expiration and invalid token errors
      if (response.status === 401 && (
        errorData.message === 'Token has expired' || 
        errorData.message === 'Invalid token' ||
        errorData.message === 'Token is invalid or has been logged out' ||
        errorData.message === 'No token provided'
      )) {
        console.log('🔄 Token issue detected, attempting refresh...');
        
        // For "No token provided" error, don't try to refresh - just redirect to login
        if (errorData.message === 'No token provided') {
          console.log('🔐 No token provided, redirecting to login...');
          // Clear any invalid tokens
          clearTokens();
          throw {
            status: 401,
            message: 'يجب تسجيل الدخول أولاً',
            data: errorData,
            redirectToLogin: true
          };
        }
        
        const newToken = await refreshAuthToken();
        
        if (newToken) {
          // Retry the original request with new token
          console.log('🔄 Retrying request with new token...');
          headers['Authorization'] = `Bearer ${newToken}`;
          
          const retryResponse = await fetch(url, {
            headers,
            ...options,
            signal: AbortSignal.timeout(30000),
          });
          
          if (!retryResponse.ok) {
            let retryErrorData;
            try {
              retryErrorData = await retryResponse.json();
            } catch (e) {
              retryErrorData = { message: 'خطأ غير معروف' };
            }
            
            console.error(`[API Error] ${retryResponse.status}: ${retryErrorData.message || 'خطأ غير معروف'}`);
            throw {
              status: retryResponse.status,
              message: retryErrorData.message || 'حدث خطأ أثناء الاتصال بالخادم',
              data: retryErrorData
            };
          }
          
          if (retryResponse.status === 204) {
            return null;
          }
          
          const retryData = await retryResponse.json();
          console.log('[API Response]', retryData);
          return retryData;
        } else {
          // Refresh failed, redirect to login
          console.log('❌ Token refresh failed, redirecting to login...');
          clearTokens();
          window.location.href = '/login';
          throw {
            status: 401,
            message: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
            data: errorData
          };
        }
      }
      
      console.error(`[API Error] ${response.status}: ${errorData.message || 'خطأ غير معروف'}`);
      throw {
        status: response.status,
        message: errorData.message || 'حدث خطأ أثناء الاتصال بالخادم',
        data: errorData
      };
    }
    
    // Handle empty responses
    if (response.status === 204) {
      return null;
    }
    
    const data = await response.json();
    console.log('[API Response]', data);
    return data;
  } catch (error) {
    // التعامل مع أخطاء الشبكة والـ SSL
    if (!error.status) {
      console.error('[API Network Error]', error);
      
      // Handle specific SSL/TLS errors
      if (error.message && error.message.includes('SSL')) {
        throw {
          status: 0,
          message: 'خطأ في الاتصال الآمن. يرجى التحقق من إعدادات الخادم أو استخدام HTTP بدلاً من HTTPS.',
          originalError: error
        };
      }
      
      // Handle timeout errors
      if (error.name === 'AbortError') {
        throw {
          status: 0,
          message: 'انتهت مهلة الاتصال. يرجى المحاولة مرة أخرى.',
          originalError: error
        };
      }
      
      throw {
        status: 0,
        message: 'تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت الخاص بك.',
        originalError: error
      };
    }
    
    throw error;
  }
};

/**
 * التحقق من اتصال الخادم
 * @returns {Promise<boolean>} true إذا كان الخادم متاحاً
 */
const checkServerConnection = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/employees/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch (error) {
    console.error('❌ Server connection check failed:', error);
    return false;
  }
};

/**
 * وحدة المستخدمين API
 */
export const userAPI = {
  /**
   * إنشاء مستخدم وموظف جديد
   * @param {Object} userData - بيانات المستخدم والموظف
   * @returns {Promise} وعد بالبيانات الناتجة
   */
  createUserWithEmployee: (userData) => {
    return apiRequest('/users/add-employee', {
      method: 'POST',
      body: userData
    });
  },
  
  /**
   * تسجيل الدخول
   * @param {Object} credentials - بيانات تسجيل الدخول
   * @returns {Promise} وعد ببيانات المستخدم وتوكن الجلسة
   */
  login: (credentials) => {
    return apiRequest('/employees/login', {
      method: 'POST',
      body: credentials
    });
  },
  
  /**
   * تحديث التوكن
   * @param {string} refreshToken - refresh token
   * @returns {Promise} وعد بالتوكنات الجديدة
   */
  refreshToken: (refreshToken) => {
    return apiRequest('/employees/refresh-token', {
      method: 'POST',
      body: { refreshToken }
    });
  },
  
  /**
   * تسجيل الخروج
   * @returns {void}
   */
  logout: () => {
    clearTokens();
  }
};

/**
 * وحدة الموظفين API
 */
export const employeeAPI = {
  /**
   * الحصول على إحصائيات لوحة التحكم (لا يتطلب مصادقة)
   * @returns {Promise} وعد بإحصائيات لوحة التحكم
   */
  getDashboardStats: () => {
    return apiRequest('/employees/dashboard/stats');
  },

  /**
   * الحصول على قائمة الموظفين
   * @param {Object} filters - فلاتر البحث (اختياري)
   * @returns {Promise} وعد بقائمة الموظفين
   */
  getAllEmployees: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value);
      }
    });
    return apiRequest(`/employees?${params.toString()}`);
  },

  /**
   * الحصول على قائمة الموظفين للحضور (مبسط)
   * @returns {Promise} وعد بقائمة الموظفين
   */
  getEmployeesForAttendance: () => {
    return apiRequest('/employees/attendance');
  },
  
  /**
   * الحصول على موظف محدد بواسطة المعرف
   * @param {string} id - معرف الموظف
   * @returns {Promise} وعد ببيانات الموظف
   */
  getEmployeeById: (id) => {
    return apiRequest(`/employees/${id}`);
  },
  
  /**
   * تحديث بيانات موظف
   * @param {string} id - معرف الموظف
   * @param {Object} data - البيانات المحدثة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  updateEmployee: (id, data) => {
    return apiRequest(`/employees/${id}`, {
      method: 'PATCH',
      body: data
    });
  },
  
  /**
   * إنشاء موظف جديد
   * @param {Object} data - بيانات الموظف
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  createEmployee: (data) => {
    return apiRequest('/employees/register', {
      method: 'POST',
      body: data
    });
  },

  /**
   * حذف موظف
   * @param {string} id - معرف الموظف
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteEmployee: (id) => {
    return apiRequest(`/employees/${id}`, {
      method: 'DELETE'
    });
  }
};

/**
 * وحدة العملاء API
 */
export const customerAPI = {
  /**
   * الحصول على قائمة العملاء
   * @returns {Promise} وعد بقائمة العملاء
   */
  getAllCustomers: () => {
    return apiRequest('/customers');
  },
  
  /**
   * إنشاء عميل جديد
   * @param {Object} data - بيانات العميل
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  createCustomer: (data) => {
    return apiRequest('/customers/addNewCustomer', {
      method: 'POST',
      body: data
    });
  },
  
  /**
   * تحديث بيانات عميل
   * @param {string} id - معرف العميل
   * @param {Object} data - البيانات المحدثة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  updateCustomer: (id, data) => {
    return apiRequest(`/customers/${id}`, {
      method: 'PATCH',
      body: data
    });
  },
  
  /**
   * حذف عميل
   * @param {string} id - معرف العميل
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteCustomer: (id) => {
    return apiRequest(`/customers/${id}`, {
      method: 'DELETE'
    });
  }
};

/**
 * وحدة الأصناف API
 */
export const supplierAPI = {
  /**
   * الحصول على قائمة الأصناف
   * @returns {Promise} وعد بقائمة الأصناف
   */
  getAllSuppliers: () => {
    return apiRequest('/suppliers?limit=1000&page=1');
  },
  
  /**
   * إنشاء مورد جديد
   * @param {Object} data - بيانات الصنف
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  createSupplier: (data) => {
    return apiRequest('/suppliers/NewSupplier', {
      method: 'POST',
      body: data
    });
  },
  
  /**
   * تحديث بيانات مورد
   * @param {string} id - معرف الصنف
   * @param {Object} data - البيانات المحدثة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  updateSupplier: (id, data) => {
    return apiRequest(`/suppliers/${id}`, {
      method: 'PUT',
      body: data
    });
  },
  
  /**
   * حذف مورد
   * @param {string} id - معرف الصنف
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteSupplier: (id) => {
    return apiRequest(`/suppliers/${id}`, {
      method: 'DELETE'
    });
  }
};

/**
 * وحدة الرحلات API
 */
export const tripAPI = {
  getTrips: async () => {
    try {
      const data = await apiRequest('/trips/AllTrips');
      console.log('🔍 Backend response for trips:', data);
      console.log('🔍 Trips array from backend:', data.data?.trips);
      console.log('🔍 Number of trips:', data.data?.trips?.length || 0);
      return data.data.trips;
    } catch (error) {
      console.error('Error fetching trips:', error);
      throw error;
    }
  },
  /**
   * الحصول على قائمة الرحلات من الخادم
   * @returns {Promise} وعد بقائمة الرحلات
   */
  getAllTrips: () => {
    return apiRequest('/trips/AllTrips');
  },
  
  /**
   * الحصول على رحلة محددة بواسطة المعرف
   * @param {string} id - معرف الرحلة
   * @returns {Promise} وعد ببيانات الرحلة
   */
  getTripById: (id) => {
    return apiRequest(`/trips/${id}`);
  },
  
  /**
   * إنشاء رحلة جديدة
   * @param {Object} data - بيانات الرحلة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  createTrip: (data) => {
    // Detect if paymentProof is a file or base64 string
    let hasFile = false;
    let formData;
    if (data.paymentProof && (data.paymentProof instanceof File || typeof data.paymentProof === 'string' && data.paymentProof.startsWith('data:'))) {
      hasFile = true;
      formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'paymentProof' && typeof value === 'string' && value.startsWith('data:')) {
          // Convert base64 to Blob
          const arr = value.split(',');
          const mime = arr[0].match(/:(.*?);/)[1];
          const bstr = atob(arr[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          const file = new File([u8arr], 'paymentProof.png', { type: mime });
          formData.append('paymentProof', file);
        } else if (key === 'paymentProof' && value instanceof File) {
          formData.append('paymentProof', value);
        } else {
          formData.append(key, value);
        }
      });
    }
    
    // Use the proper API endpoint with apiRequest helper
    const url = `${API_BASE_URL}/trips/NewTrip`;
    console.log(`[API Request] POST ${url}`);
    console.log('[API Request] Body:', JSON.stringify(data, null, 2));
    console.log('[API Request] API_BASE_URL:', API_BASE_URL);
    console.log('[API Request] Token exists:', !!getAuthToken());
    
    const headers = {
      ...(hasFile ? {} : { 'Content-Type': 'application/json' }),
      ...(getAuthToken() ? { 'Authorization': `Bearer ${getAuthToken()}` } : {}),
    };
    
    return fetch(url, {
      method: 'POST',
      headers,
      body: hasFile ? formData : JSON.stringify(data),
      signal: AbortSignal.timeout(30000), // 30 second timeout
    }).then(async (res) => {
      console.log(`[API Response] Status: ${res.status} ${res.statusText}`);
      const responseText = await res.text();
      console.log(`[API Response] Body: ${responseText}`);
      
      if (!res.ok) {
        let errorMsg = 'Unknown error';
        try {
          const errorData = JSON.parse(responseText);
          errorMsg = errorData.message || responseText;
        } catch (e) {
          errorMsg = responseText;
        }
        console.error(`[API Error] ${res.status}: ${errorMsg}`);
        throw new Error(errorMsg);
      }
      
      // If successful, parse as JSON
      try {
        const parsedResponse = JSON.parse(responseText);
        console.log('[API Success] Parsed response:', parsedResponse);
        return parsedResponse;
      } catch (parseError) {
        console.error('[API Error] Failed to parse JSON response:', parseError);
        throw new Error('Invalid JSON response from server');
      }
    });
  },
  
  /**
   * تحديث بيانات رحلة
   * @param {string} id - معرف الرحلة
   * @param {Object} data - البيانات المحدثة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  updateTrip: (id, data) => {
    console.log('🔄 tripAPI.updateTrip - Trip ID:', id);
    console.log('🔄 tripAPI.updateTrip - Data:', data);
    console.log('🔄 tripAPI.updateTrip - API URL:', `${API_BASE_URL}/trips/${id}`);
    
    return apiRequest(`/trips/${id}`, {
      method: 'PATCH',
      body: data
    }).then(response => {
      console.log('✅ tripAPI.updateTrip - Success response:', response);
      return response;
    }).catch(error => {
      console.error('❌ tripAPI.updateTrip - Error:', error);
      throw error;
    });
  },
  
  /**
   * حذف رحلة
   * @param {string} id - معرف الرحلة
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteTrip: (id) => {
    return apiRequest(`/trips/${id}`, {
      method: 'DELETE'
    });
  },
  
  /**
   * الحصول على قائمة الرحلات من localStorage (fallback)
   * @returns {Array} قائمة الرحلات
   */
  getTripsFromStorage: () => {
    try {
      const trips = localStorage.getItem('trips');
      return trips ? JSON.parse(trips) : [];
    } catch (error) {
      console.error('Error reading trips from localStorage:', error);
      return [];
    }
  },
  
  /**
   * حفظ الرحلات في localStorage
   * @param {Array} trips - قائمة الرحلات
   */
  saveTripsToStorage: (trips) => {
    try {
      localStorage.setItem('trips', JSON.stringify(trips));
    } catch (error) {
      console.error('Error saving trips to localStorage:', error);
    }
  }
};

/**
 * وحدة عروض الأسعار API
 */
export const quotationAPI = {
  /**
   * الحصول على قائمة عروض الأسعار
   * @param {Object} filters - فلاتر البحث
   * @returns {Promise} وعد بقائمة عروض الأسعار
   */
  getAllQuotations: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') {
        params.append(key, value);
      }
    });
    return apiRequest(`/quotations?${params.toString()}`);
  },

  /**
   * الحصول على عرض سعر محدد بواسطة المعرف
   * @param {string} id - معرف عرض السعر
   * @returns {Promise} وعد ببيانات عرض السعر
   */
  getQuotationById: (id) => {
    return apiRequest(`/quotations/${id}`);
  },

  /**
   * إنشاء عرض سعر جديد
   * @param {Object} data - بيانات عرض السعر
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  createQuotation: (data) => {
    return apiRequest('/quotations', {
      method: 'POST',
      body: data
    });
  },

  /**
   * تحديث بيانات عرض سعر
   * @param {string} id - معرف عرض السعر
   * @param {Object} data - البيانات المحدثة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  updateQuotation: (id, data) => {
    return apiRequest(`/quotations/${id}`, {
      method: 'PUT',
      body: data
    });
  },

  /**
   * حذف عرض سعر
   * @param {string} id - معرف عرض السعر
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteQuotation: (id) => {
    return apiRequest(`/quotations/${id}`, {
      method: 'DELETE'
    });
  },

  /**
   * تغيير حالة عرض السعر
   * @param {string} id - معرف عرض السعر
   * @param {string} status - الحالة الجديدة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  changeQuotationStatus: (id, status) => {
    return apiRequest(`/quotations/${id}/status`, {
      method: 'PATCH',
      body: { status }
    });
  },
};

/**
 * وحدة الفواتير API
 */
export const invoiceAPI = {
  /**
   * الحصول على قائمة الفواتير
   * @param {Object} filters - فلاتر البحث
   * @returns {Promise} وعد بقائمة الفواتير
   */
  getAllInvoices: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') {
        params.append(key, value);
      }
    });
    return apiRequest(`/invoices?${params.toString()}`);
  },

  /**
   * الحصول على فاتورة محددة بواسطة المعرف
   * @param {string} id - معرف الفاتورة
   * @returns {Promise} وعد ببيانات الفاتورة
   */
  getInvoiceById: (id) => {
    return apiRequest(`/invoices/${id}`);
  },

  /**
   * إنشاء فاتورة جديدة
   * @param {Object} data - بيانات الفاتورة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  createInvoice: (data) => {
    return apiRequest('/invoices', {
      method: 'POST',
      body: data
    });
  },

  /**
   * تحديث بيانات فاتورة
   * @param {string} id - معرف الفاتورة
   * @param {Object} data - البيانات المحدثة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  updateInvoice: (id, data) => {
    return apiRequest(`/invoices/${id}`, {
      method: 'PATCH',
      body: data
    });
  },

  /**
   * حذف فاتورة
   * @param {string} id - معرف الفاتورة
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteInvoice: (id) => {
    return apiRequest(`/invoices/${id}`, {
      method: 'DELETE'
    });
  },


  /**
   * الحصول على إحصائيات الفواتير
   * @param {Object} filters - فلاتر البحث
   * @returns {Promise} وعد بإحصائيات الفواتير
   */
  getInvoiceStats: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        params.append(key, value);
      }
    });
    return apiRequest(`/invoices/stats?${params.toString()}`);
  },

  /**
   * إضافة بند جديد للفاتورة
   * @param {string} id - معرف الفاتورة
   * @param {Object} item - بيانات البند الجديد
   * @returns {Promise} وعد بالفاتورة المحدثة
   */
  addInvoiceItem: (id, item) => {
    return apiRequest(`/invoices/${id}/items`, {
      method: 'POST',
      body: item
    });
  },

  /**
   * الحصول على فواتير رحلة محددة
   * @param {string} tripId - معرف الرحلة
   * @returns {Promise} وعد بقائمة الفواتير
   */
  getInvoicesByTrip: (tripId) => {
    return apiRequest(`/invoices/trip/${tripId}`);
  },

  /**
   * تصدير الفاتورة إلى Excel
   * @param {string} id - معرف الفاتورة
   * @returns {Promise} وعد بملف Excel
   */
  exportToExcel: (id) => {
    const token = getAuthToken();
    if (!token) {
      return Promise.reject(new Error('No authentication token found'));
    }

    return fetch(`${API_BASE_URL}/invoices/export/excel/${id}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    }).then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.blob();
    }).then(blob => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `فاتورة_${id}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    });
  },

  /**
   * تصدير الفاتورة إلى Excel (بيانات فقط)
   * @param {string} id - معرف الفاتورة
   * @returns {Promise} وعد بملف Excel
   */
  exportToExcelSimple: (id) => {
    const token = getAuthToken();
    if (!token) {
      return Promise.reject(new Error('No authentication token found'));
    }

    return fetch(`${API_BASE_URL}/invoices/export/excel-simple/${id}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    }).then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.blob();
    }).then(blob => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `فاتورة_${id}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    });
  },
};

/**
 * وحدة الحضور والانصراف API
 */
export const attendanceAPI = {
  /**
   * تسجيل الحضور
   * @param {string} employeeId - معرف الموظف
   * @returns {Promise} وعد بنتيجة تسجيل الحضور
   */
  checkIn: (employeeId) => {
    return apiRequest(`/attendance/check-in/${employeeId}`, {
      method: 'POST'
    });
  },

  /**
   * تسجيل الانصراف
   * @param {string} employeeId - معرف الموظف
   * @returns {Promise} وعد بنتيجة تسجيل الانصراف
   */
  checkOut: (employeeId) => {
    return apiRequest(`/attendance/check-out/${employeeId}`, {
      method: 'POST'
    });
  },

  /**
   * الحصول على سجلات الحضور لفترة زمنية محددة
   * @param {string} employeeId - معرف الموظف
   * @param {string} startDate - تاريخ البداية
   * @param {string} endDate - تاريخ النهاية
   * @returns {Promise} وعد بسجلات الحضور
   */
  getAttendanceForDateRange: (employeeId, startDate, endDate) => {
    return apiRequest(`/attendance/employee/${employeeId}/range?startDate=${startDate}&endDate=${endDate}`);
  },

  /**
   * الحصول على ملخص الحضور الشهري لموظف
   * @param {string} employeeId - معرف الموظف
   * @param {number} year - السنة
   * @param {number} month - الشهر
   * @returns {Promise} وعد بملخص الحضور
   */
  getMonthlySummary: (employeeId, year, month) => {
    return apiRequest(`/attendance/employee/${employeeId}/summary?year=${year}&month=${month}`);
  },

  /**
   * الحصول على سجلات الحضور لجميع الموظفين في شهر محدد
   * @param {number} year - السنة
   * @param {number} month - الشهر
   * @returns {Promise} وعد بسجلات الحضور لجميع الموظفين
   */
  getAllEmployeesMonthlyAttendance: (year, month) => {
    return apiRequest(`/attendance/all-employees/monthly?year=${year}&month=${month}`);
  },

  /**
   * تحديث سجل الحضور
   * @param {string} attendanceId - معرف سجل الحضور
   * @param {Object} updates - البيانات المحدثة
   * @returns {Promise} وعد بنتيجة التحديث
   */
  updateAttendance: (attendanceId, updates) => {
    return apiRequest(`/attendance/${attendanceId}`, {
      method: 'PUT',
      body: updates
    });
  },

  updateAttendanceStatus: (attendanceId, status) => {
    return apiRequest(`/attendance/${attendanceId}/status`, {
      method: 'PATCH',
      body: { status }
    });
  },

  createAttendance: (attendanceData) => {
    return apiRequest('/attendance/create', {
      method: 'POST',
      body: attendanceData
    });
  },

  /**
   * حذف سجل الحضور
   * @param {string} attendanceId - معرف سجل الحضور
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteAttendance: (attendanceId) => {
    return apiRequest(`/attendance/${attendanceId}`, {
      method: 'DELETE'
    });
  },

  /**
   * الحصول على الإجازات لشهر محدد
   * @param {number} year - السنة
   * @param {number} month - الشهر
   * @returns {Promise} وعد بقائمة الإجازات
   */
  getHolidaysForMonth: (year, month) => {
    return apiRequest(`/attendance/holidays/month?year=${year}&month=${month}`);
  },

  /**
   * إنشاء إجازة جديدة
   * @param {Object} holidayData - بيانات الإجازة
   * @returns {Promise} وعد بنتيجة إنشاء الإجازة
   */
  createHoliday: (holidayData) => {
    return apiRequest('/attendance/holidays', {
      method: 'POST',
      body: holidayData
    });
  },

  /**
   * تحديث إجازة
   * @param {string} holidayId - معرف الإجازة
   * @param {Object} updates - البيانات المحدثة
   * @returns {Promise} وعد بنتيجة التحديث
   */
  updateHoliday: (holidayId, updates) => {
    return apiRequest(`/attendance/holidays/${holidayId}`, {
      method: 'PUT',
      body: updates
    });
  },

  /**
   * حذف إجازة
   * @param {string} holidayId - معرف الإجازة
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteHoliday: (holidayId) => {
    return apiRequest(`/attendance/holidays/${holidayId}`, {
      method: 'DELETE'
    });
  },

  /**
   * التحقق من كون تاريخ محدد إجازة
   * @param {string} date - التاريخ للتحقق
   * @returns {Promise} وعد بنتيجة التحقق
   */
  isHoliday: (date) => {
    return apiRequest(`/attendance/holidays/check?date=${date}`);
  },
};

/**
 * وحدة أنواع السيارات API
 */
export const carTypeAPI = {
  /**
   * الحصول على قائمة أنواع السيارات
   * @returns {Promise} وعد بقائمة أنواع السيارات
   */
  getAllCarTypes: () => {
    return apiRequest('/cartypes');
  },
  
  /**
   * إنشاء نوع سيارة جديد
   * @param {string} name - اسم نوع السيارة
   * @returns {Promise} وعد بالبيانات المحدثة
   */
  addCarType: (name) => {
    return apiRequest('/cartypes', {
      method: 'POST',
      body: { name }
    });
  },
  
  /**
   * حذف نوع سيارة
   * @param {string} id - معرف نوع السيارة
   * @returns {Promise} وعد بنتيجة الحذف
   */
  deleteCarType: (id) => {
    return apiRequest(`/cartypes/${id}`, {
      method: 'DELETE'
    });
  }
};
