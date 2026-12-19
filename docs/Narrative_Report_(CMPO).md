# **1. Document Purpose** 

This document is the group's working plan for developing the NextFlavor Restaurant Ordering and Fulfillment System. It defines the system workflow, the six assigned components, member responsibilities, the proposed API connection, the six-week development schedule, testing requirements, and expected deliverables. 

The project is intended as a learning-by-building activity. The group will create small working versions, test them, document errors, fix problems, and improve the system. 

# **2. Learning Objectives** 

- Practice software development by turning system requirements into working components. 

- Understand how frontend applications communicate with backend services through APIs. 

- Use Kong CE as the API gateway. 

- Practice testing with sample data, Postman, and browser developer tools. 

- Learn to identify, document, and fix software errors. 

- Explain each member's assigned component and contribution. 

# **3. Project Overview: What the Group Will Build** 

NextFlavor will use a customer kiosk for placing food orders. 

The system will: 

- Allow customers to select food using the kiosk. 

- Generate a unique order number. 

- Set the initial payment status to PENDING. 

- Allow cashiers to record payment. 

- Send paid orders to the kitchen. 

- Allow kitchen staff to update orders to PREPARING and READY. 

- Display order numbers on a public status screen. 

- Remove completed or cancelled orders from the active display. 

Assigned components 

|Member|Components|Main Responsibility|
|---|---|---|
|Impreso|ERPNext + HRMS|Menu, prices, users, sales,<br>and data|



|Pajarillo|Kong CE|API gateway and routing|
|---|---|---|
|Dumalaon|Customer Kiosk|Customer ordering<br>interface|
|Untalan|Cashier POS|Orders and payment|
|Sarmiento|Kitchen Display|Paid orders and kitchen<br>queue|
|Cruz|Order Status Display|Public order status screen|



# **4. Required Order Workflow** 

1.Customer selects menu items using the Customer Kiosk. 

2.System creates a unique public order number with payment status PENDING. 

3.Order Status Display shows the order under PAYMENT. 

4.Cashier finds the order and records payment. 

5.Order becomes PAID and appears in the kitchen. 

6.Kitchen staff marks the order PREPARING, then READY. 

7.Public display automatically moves the order number. 

- 8.Authorized staff complete or release the order. 

9.Completed or cancelled orders disappear from active displays. 

# **5. Status Rules** 

|**Payment Status**|**Fulfillment Status**|**Display**|
|---|---|---|
|PENDING|RECEIVED|PAYMENT|
|PAID|RECEIVED|PREPARING|
|PAID|PREPARING|PREPARING|
|PAID|READY|READY|
|PAID|COMPLETED|Removed|
|CANCELLED|CANCELLED|Removed|



Payment status and fulfillment status must remain separate. 

# **6. Simplified Requirements by Component** 

This section contains the individual responsibilities of all six members, including their specific tasks and requirements. 

- **Member 1 – ERPNext + HRMS:** Installation, menu setup, prices, users, and sales/payment records. 

- **Member 2 – Kong CE:** Installation, API routes, services, CORS, and gateway configuration. 

- **Member 3 – Customer Kiosk:** Menu display, shopping cart, quantity changes, and order submission. 

- **Member 4 – Cashier POS:** Order searching, cashier access, payment recording, and payment status updates. 

- **Member 5 – Kitchen Display System:** Paid orders, preparation queue, and READY status updates. 

- **Member 6 – Order Status Display:** Public order numbers, three status columns, automatic updates, and full-screen display. 

# **7. Suggested API Contract** 

The proposed API endpoints include: 

|**Method**|**Endpoint**|**Purpose**|
|---|---|---|
|GET|/api/v1/menu|Retrieve menu|
|POST|/api/v1/orders|Create order|
|GET|/api/v1/orders/<br>{order_no}|Retrieve order|
|GET|/api/v1/orders/<br>{order_no}/payment|Retrieve payment<br>information|
|POST/PATCH|/api/v1/orders/<br>{order_no}/payment|Record payment|
|POST/PATCH|/api/v1/orders/<br>{order_no}/preparing|Start preparation|
|POST/PATCH|/api/v1/orders/<br>{order_no}/ready|Mark order ready|
|POST/PATCH|/api/v1/orders/<br>{order_no}/complete|Complete order|
|GET|/api/v1/kitchen/orders|Retrieve kitchen queue|
|GET|/api/v1/display/orders|Retrieve public display<br>information|



# **8. Six-Week Development Timeline** 

|**Week**|**Group Goal**|
|---|---|
|1|Setup, roles, API draft, respiratory, and<br>first screens|
|2|Local prototypes using sample data|
|3|First API integration through Kong|
|4|End-to-end order workflow|
|5|Bug fixing, negative tests, and LAN<br>integration|



6 Final demonstration and technical defense 

# **9. Weekly Checkpoints and Evidence** 

Each week requires evidence of progress, such as: 

- Screenshots of setup and mockups. 

- Working prototypes. 

- Successful API requests. 

- End-to-end order demonstration. 

- Bug logs and test results. 

- Final documentation and demonstration. 

# **10. Required Trial-and-Error / Bug-Fixing Habit** 

The group must follow this debugging process: 

1. Write the exact problem. 

2. Capture evidence. 

3. Make one small change. 

4. Retest the same case. 

5. Record the result. 

6. Ask for help if necessary. 

A sample bug log is also included. 

# **11. Learning Resources and Tools** 

## **Basic software:** 

- Visual Studio Code 

- Git 

- Google Chrome 

## **API development and testing:** 

- Node.js 

- Postman 

- Docker Desktop 

## **Learning resources:** 

- W3Schools HTML 

- W3Schools CSS 

- JavaScript 

- Fetch API 

- JSON 

- Bootstrap 5 

- React 

- SQL 

- Git 

- Node.js 

# **12. Mandatory End-to-End Acceptance Test** 

The group must demonstrate that: 

1. ERPNext and Kong start successfully. 

2. Kiosk retrieves the menu through Kong. 

3. Customer submits an order. 

4. Order receives a unique number. 

5. Cashier records payment. 

6. Kitchen receives the paid order. 

7. Kitchen updates the order to PREPARING and READY. 

8. Public display updates automatically. 

9. Authorized staff complete the order. 

10. Completed orders disappear from active displays. 

# **13. Individual Deliverables** 

Each member must provide: 

- Working component. 

- Source code/configuration. 

- README documentation. 

- Interface/API notes. 

- Test evidence. 

- Security notes. 

- Technical defense. 

# **14. Group Deliverables** 

- Integrated six-component system. 

- Architecture and network diagrams. 

- API specification. 

- Data mapping notes. 

- End-to-end test plan. 

- Bug log. 

- Known limitations and improvements. 

- Final demonstration. 

# **15. Recommended Evaluation Rubric** 

|**Assessment Area**|**Weight**|
|---|---|
|Individual component functionality|25%|
|Group end-to-end integration|25%|
|Technical implementation quality|15%|
|Testing and reliability|10%|
|Security and access control|10%|
|Documentation and reproducibility|10%|
|Technical defense|5%|
|**TOTAL**|**100%**|



# **16. Out of Scope for the Minimum Project** 

- Production BIR accreditation. 

- Production payment gateway settlement. 

- Native mobile applications. 

- Multi-branch enterprise deployment. 

- Advanced loyalty and delivery integrations. 

- Direct modification of ERPNext core source code without approval. 

# **17. Definition of Done** 

The project is considered complete when each member's component works independently, the group solution works together over the common LAN, the mandatory end-to-end test passes, documentation is complete, and every member can explain and defend their assigned work. 

