# 🔐 CivilDoc AI - 访问码管理指南

## 🎯 **当前访问码状态**

### **⚠️ 安全警告**
- 访问码目前存储在前端代码中
- GitHub 仓库是公开的，任何人都可以查看访问码
- **需要立即采取安全措施**

---

## 🔧 **立即安全解决方案**

### **方案 1：动态访问码生成 (推荐)**

创建基于时间的动态访问码，每天自动变化：

```javascript
// 基于日期的访问码生成
function generateDailyCode() {
    const today = new Date();
    const dateString = today.getFullYear() + 
                      String(today.getMonth() + 1).padStart(2, '0') + 
                      String(today.getDate()).padStart(2, '0');
    return 'civil' + dateString; // 例如: civil20241211
}

// 基于周的访问码
function generateWeeklyCode() {
    const today = new Date();
    const week = Math.ceil((today.getDate()) / 7);
    const month = today.getMonth() + 1;
    return 'partner' + month + week; // 例如: partner122
}
```

### **方案 2：分层访问码系统**

不同类型的访问者使用不同级别的访问码：

```javascript
const accessLevels = {
    'demo-basic': ['demo.html'],           // 基础演示
    'partner-full': ['demo.html', 'partner-demo.html'], // 合伙人全访问
    'investor-premium': ['*']              // 投资者全权限
};
```

---

## 🛡️ **GitHub 代码库安全措施**

### **立即行动项目**

#### **1. 私有化仓库 (最重要)**
```bash
# 在 GitHub 上操作
1. 进入仓库设置: https://github.com/yuxuan980925/civildoc-ai1/settings
2. 滚动到 "Danger Zone"
3. 点击 "Change repository visibility"
4. 选择 "Make private"
5. 确认操作
```

#### **2. 移除敏感信息**
- 从代码中移除所有访问码
- 使用环境变量或外部配置
- 清理 Git 历史中的敏感信息

#### **3. 访问控制重构**
```javascript
// 新的安全访问检查方式
async function validateAccess(code, level) {
    // 调用安全的验证服务
    const response = await fetch('/api/validate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({code, level})
    });
    return response.json();
}
```

---

## 🔄 **访问码更新流程**

### **临时解决方案 (立即可用)**

1. **更改当前访问码**
2. **设置个人化访问码**
3. **定期轮换机制**

### **长期解决方案**

1. **部署专用访问服务**
2. **集成身份验证系统**
3. **实施访问日志监控**

---

## 📱 **操作指南**

### **立即更改访问码**
编辑 `public/auth.html` 第 76-81 行：

```javascript
const validCodes = [
    'your-secret-code-1',    // 只有您知道
    'partner-meeting-' + new Date().getMonth(), // 动态码
    'temp-access-' + Math.random().toString(36).substr(2, 8) // 随机码
];
```

### **为特定合伙人生成专用码**
```javascript
function generatePartnerCode(partnerName, date) {
    return btoa(partnerName + '-' + date).substring(0, 12);
}
// 例如: generatePartnerCode('张总', '2024-12-11') 
```

---

## 🚨 **紧急安全检查清单**

### **立即执行 (5分钟内)**
- [ ] 更改所有当前访问码
- [ ] 通知已分享访问码的人员新的访问码
- [ ] 检查最近的访问日志

### **短期执行 (今天内)**
- [ ] 将 GitHub 仓库设为私有
- [ ] 重新部署更新的访问码
- [ ] 创建访问码轮换计划

### **长期规划 (本周内)**
- [ ] 实施服务器端访问验证
- [ ] 设置访问监控和报警
- [ ] 建立访问审计流程

---

## 💡 **最佳实践建议**

### **访问码设计原则**
1. **复杂性**: 至少12位，包含字母数字
2. **唯一性**: 每个合伙人使用不同访问码
3. **时效性**: 设置访问码有效期
4. **可追踪**: 记录访问码使用情况

### **分享安全**
1. **私密渠道**: 通过私人微信/邮件分享
2. **口头确认**: 电话确认访问码收到
3. **使用指导**: 告知访问码的使用规则
4. **及时回收**: 演示结束后立即更换

---

## 🎯 **推荐的安全访问码**

基于当前日期生成的建议访问码：

```
合伙人专用: partner-secure-2024
投资者专用: investor-confidential
临时访问: temp-demo-today
紧急访问: emergency-backup
```

**⚠️ 使用这些访问码前，请先私有化您的 GitHub 仓库！**
