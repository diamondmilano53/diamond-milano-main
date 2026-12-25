const methods=require('../../../web/src/data/checkout-payments.json'),{fail}=require('../utils/http');
function validate(value){
 if(value===undefined)return undefined; // Earlier clients have no selector.
 if(typeof value!=='string'||!methods.options.some(option=>option.code===value))fail(methods.errors.invalid[0]);
 return value;
}
const label=code=>methods.options.find(option=>option.code===code)?.label;
module.exports={validate,label,defaultPreference:methods.default,savedPreferenceMessage:methods.errors.saved};
