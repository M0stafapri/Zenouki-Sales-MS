
import React from "react";

export function checkDuplicateEmployee(employees, formData, currentEmployee = null) {
  const duplicates = {
    username: employees.find(emp => emp.username === formData.username && emp.id !== currentEmployee?.id),
    personalId: employees.find(emp => emp.personalId === formData.personalId && emp.id !== currentEmployee?.id),
    phones: employees.find(emp => {
      if (emp.id === currentEmployee?.id) return false;
      if (!formData.managedPhones || !emp.managedPhones) return false;
      
      // تعديل طريقة مقارنة أرقام الهواتف
      const currentPhones = formData.managedPhones.split('\n')
        .map(phone => phone.trim())
        .filter(phone => phone.length > 0);
      
      if (currentPhones.length === 0) return false;
      
      const existingPhones = emp.managedPhones ? emp.managedPhones.split('\n')
        .map(phone => phone.trim())
        .filter(phone => phone.length > 0) : [];
      
      return currentPhones.some(phone => existingPhones.includes(phone));
    })
  };

  const errors = [];
  
  if (duplicates.username) {
    errors.push(`اسم المستخدم "${formData.username}" مستخدم بالفعل`);
  }
  
  if (duplicates.personalId) {
    errors.push(`الرقم الشخصي "${formData.personalId}" مستخدم بالفعل`);
  }
  
  if (duplicates.phones) {
    const currentPhones = formData.managedPhones.split('\n')
      .map(phone => phone.trim())
      .filter(phone => phone.length > 0);
    
    // إضافة تفاصيل أكثر عن الأرقام المكررة
    const duplicatedPhones = currentPhones.filter(phone => {
      return employees.some(emp => {
        if (emp.id === currentEmployee?.id) return false;
        const existingPhones = emp.managedPhones ? emp.managedPhones.split('\n')
          .map(p => p.trim())
          .filter(p => p.length > 0) : [];
        return existingPhones.includes(phone);
      });
    });
    
    if (duplicatedPhones.length > 0) {
      errors.push(`رقم الهاتف ${duplicatedPhones.join(', ')} مستخدم بالفعل`);
    }
  }

  return {
    hasDuplicates: errors.length > 0,
    errors
  };
}
