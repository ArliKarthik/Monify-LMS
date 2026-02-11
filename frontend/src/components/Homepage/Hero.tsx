import { useState } from 'react';
import {FileText, Users, Clock, Calculator, CheckCircle, ArrowRight, FileSignature, Zap, Shield, Eye, DollarSign, TrendingUp} from 'lucide-react';
import  Login from '../auth/Login';
import Register from '../auth/Register';

const steps = [
  "Register Account",
  "Complete KYC",
  "Bank Manager Approval",
  "Apply for Loan",
  "CIBIL Evaluation",
  "Loan Manager Decision",
  "Loan Disbursal & EMI Tracking",
];

const Hero = () => {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  return (
    <>
    <section className="pt-24 pb-20 px-6 sm:px-10 lg:px-16 bg-gradient-to-br from-green-100 via-white to-green-100">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-5xl font-bold text-gray-900 mb-6">
                Fast, Secure & Smart Loan Management
              </h1>
              <p className="text-xl text-gray-600 mb-8">
                Apply for loans easily and track approvals in one place.
              </p>
              <div className="flex flex-wrap gap-4">
                <button 
                onClick={() => setIsRegisterModalOpen(true)}
                className="px-8 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold text-lg transition-colors shadow-lg shadow-blue-200">
                  Get Started
                </button>
                <button 
                onClick={() => setIsLoginModalOpen(true)}
                className="px-8 py-4 bg-white text-green-600 border-2 border-green-600 rounded-lg hover:bg-green-50 font-semibold text-lg transition-colors">
                  Login Now
                </button>
              </div>
            </div>
            <div className="relative">
              <div className="rounded-2xl overflow-hidden shadow-2xl border-8 border-white">
                <img
                  src="https://images.unsplash.com/photo-1758524944006-ba8116008496?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmaW50ZWNoJTIwbW9iaWxlJTIwYmFua2luZ3xlbnwxfHx8fDE3NzAwMjk3Njd8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                  alt="Loan Management"
                  className="w-full h-96 object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 px-28 bg-gray-50">
        {/* KEY FEATURES SECTION */}
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-12">Key Features</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-100">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <FileText className="text-blue-600" size={25} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Easy Loan Application</h3>
              <p className="text-gray-600">
                Submit loan applications quickly with our streamlined digital form process.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-100">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <Shield className="text-green-600" size={25} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Secure KYC Verification</h3>
              <p className="text-gray-600">
                Protected identity verification process ensuring data safety and compliance.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-100">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                <TrendingUp className="text-purple-600" size={25} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Automated CIBIL Scoring</h3>
              <p className="text-gray-600">
                Instant credit score evaluation for faster loan approval decisions.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-100">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                <Users className="text-orange-600" size={25} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Role-Based Access Control</h3>
              <p className="text-gray-600">
                Secure access management with different permissions for each user role.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-100">
              <div className="w-10 h-10 bg-cyan-100 rounded-lg flex items-center justify-center mb-4">
                <Clock className="text-cyan-600" size={25} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Real-Time Loan Tracking</h3>
              <p className="text-gray-600">
                Monitor your loan application status and updates in real-time.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-100">
              <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
                <Calculator className="text-indigo-600" size={25} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Smart EMI Calculation</h3>
              <p className="text-gray-600">
                Automated EMI calculation with flexible repayment schedule options.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 px-20 bg-gray-50">
            <h2 className="text-3xl text-center font-bold mb-10">
              How MONIFY Works
            </h2>
      
            <div className="flex flex-wrap justify-center items-center gap-4">
              {steps.map((step, index) => (
                <div key={index} className="flex items-center">
                  
                  <div className="p-4 border rounded bg-white shadow">
                    Step {index + 1}: {step}
                  </div>
      
                  {/* Show arrow only if NOT last step */}
                  {index !== steps.length - 1 && (
                    <ArrowRight className="mx-2 text-gray-500" size={24} />
                  )}
      
                </div>
              ))}
            </div>
          </section>
      
          {/* ELIGIBILITY CRITERIA SECTION */}
            <section className="py-20 px-6 bg-green-50">
              <div className="max-w-4xl mx-auto">
                <h2 className="text-4xl font-bold text-gray-900 text-center mb-12">Who Can Apply?</h2>
                <div className="bg-white rounded-2xl shadow-lg p-10">
                  <ul className="space-y-6">
                    <li className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <CheckCircle className="text-green-600" size={20} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 text-lg mb-1">Age 18 and above</h4>
                        <p className="text-gray-600">Applicant must be at least 18 years old to be eligible.</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <CheckCircle className="text-green-600" size={20} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 text-lg mb-1">Valid Aadhaar and PAN</h4>
                        <p className="text-gray-600">Government-issued identification documents required for verification.</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <CheckCircle className="text-green-600" size={20} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 text-lg mb-1">Completed KYC</h4>
                        <p className="text-gray-600">Know Your Customer verification must be successfully completed.</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <CheckCircle className="text-green-600" size={20} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 text-lg mb-1">Bank Manager Approved Account</h4>
                        <p className="text-gray-600">Account must be verified and approved by a bank manager.</p>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            <section className="py-20 px-28 bg-white">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-4xl font-bold text-gray-900 text-center mb-12">Why Choose MONIFY?</h2>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-xl border border-blue-200">
                    <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mb-4">
                      <FileSignature className="text-white" size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Paperless Process</h3>
                    <p className="text-gray-700">
                      100% digital application and documentation process.
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-8 rounded-xl border border-green-200">
                    <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center mb-4">
                      <Zap className="text-white" size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Fast Approvals</h3>
                    <p className="text-gray-700">
                      Quick processing and rapid approval decisions.
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-8 rounded-xl border border-purple-200">
                    <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center mb-4">
                      <Shield className="text-white" size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Secure Platform</h3>
                    <p className="text-gray-700">
                      Bank-grade security for all your transactions.
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-8 rounded-xl border border-orange-200">
                    <div className="w-12 h-12 bg-orange-600 rounded-lg flex items-center justify-center mb-4">
                      <DollarSign className="text-white" size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Transparent Interest Rates</h3>
                    <p className="text-gray-700">
                      Clear and competitive interest rates with no hidden charges.
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 p-8 rounded-xl border border-cyan-200">
                    <div className="w-12 h-12 bg-cyan-600 rounded-lg flex items-center justify-center mb-4">
                      <Eye className="text-white" size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Easy Tracking</h3>
                    <p className="text-gray-700">
                      Monitor your loan status anytime, anywhere.
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-8 rounded-xl border border-indigo-200">
                    <div className="w-12 h-12 bg-indigo-600 rounded-lg flex items-center justify-center mb-4">
                      <TrendingUp className="text-white" size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Automated Credit Decisions</h3>
                    <p className="text-gray-700">
                      AI-powered credit evaluation for fair assessments.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <Login
              isOpen={isLoginModalOpen}
              onClose={() => setIsLoginModalOpen(false)}
              onSwitchToRegister={() => {
                setIsLoginModalOpen(false);
                setIsRegisterModalOpen(true);
              }}
              setRole={() => {
                  setIsLoginModalOpen(false);
                }}

            />

            {/* Register Modal */}
            <Register
              isOpen={isRegisterModalOpen}
              onClose={() => setIsRegisterModalOpen(false)}
              onSwitchToLogin={() => {
                setIsRegisterModalOpen(false);
                setIsLoginModalOpen(true);
              }}
            />
      </>
  );
};

export default Hero;
