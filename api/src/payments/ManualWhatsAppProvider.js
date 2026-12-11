class ManualWhatsAppProvider extends require('./PaymentProvider'){
 async createPayment(){throw Object.assign(Error('Arrange payment directly with the store on WhatsApp.'),{status:409,definitive:true})}
 async getPaymentStatus(){throw Object.assign(Error('Manual payments must be confirmed by the store.'),{status:409})}
 async refund(){throw Object.assign(Error('A WhatsApp payment refund must be arranged by the store.'),{status:409})}
 async healthCheck(){return {configured:true,provider:'whatsapp',mode:'manual',online_payments:false}}
}
module.exports=ManualWhatsAppProvider;
