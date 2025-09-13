package com.uthsorgo.debug;

import com.uthsorgo.user.enums.BloodType;
import com.uthsorgo.user.enums.Gender;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * Debug controller for testing enum conversions.
 * Only enabled in development or test profiles.
 */
@RestController
@RequestMapping("/debug/enums")
@Profile({"development", "test"})
public class EnumConversionDebugController {

    /**
     * Test blood type conversion from string values.
     */
    @GetMapping("/blood-type")
    public ResponseEntity<?> testBloodTypeConversion(@RequestParam String value) {
        Map<String, Object> result = new HashMap<>();
        result.put("input", value);
        
        try {
            BloodType bloodType = BloodType.fromDisplayName(value);
            result.put("success", true);
            result.put("converted", bloodType);
            result.put("displayName", bloodType != null ? bloodType.getDisplayName() : null);
            result.put("enumName", bloodType != null ? bloodType.name() : null);
        } catch (Exception e) {
            result.put("success", false);
            result.put("error", e.getMessage());
            result.put("errorType", e.getClass().getName());
        }
        
        return ResponseEntity.ok(result);
    }
    
    /**
     * List all valid blood types with their display names.
     */
    @GetMapping("/blood-types")
    public ResponseEntity<?> listBloodTypes() {
        Map<String, String> bloodTypes = new HashMap<>();
        for (BloodType type : BloodType.values()) {
            bloodTypes.put(type.name(), type.getDisplayName());
        }
        return ResponseEntity.ok(bloodTypes);
    }
    
    /**
     * Test a complete data object with enums.
     */
    @PostMapping("/patient-data")
    public ResponseEntity<?> testPatientData(@RequestBody Map<String, Object> patientData) {
        Map<String, Object> result = new HashMap<>(patientData);
        
        try {
            // Process blood type
            if (patientData.containsKey("bloodType")) {
                String bloodTypeStr = String.valueOf(patientData.get("bloodType"));
                BloodType bloodType = BloodType.fromDisplayName(bloodTypeStr);
                result.put("convertedBloodType", bloodType);
                result.put("bloodTypeEnumName", bloodType != null ? bloodType.name() : null);
            }
            
            // Process gender
            if (patientData.containsKey("gender")) {
                String genderStr = String.valueOf(patientData.get("gender"));
                try {
                    Gender gender = Gender.valueOf(genderStr);
                    result.put("convertedGender", gender);
                } catch (Exception e) {
                    result.put("genderError", e.getMessage());
                }
            }
            
            result.put("success", true);
        } catch (Exception e) {
            result.put("success", false);
            result.put("error", e.getMessage());
        }
        
        return ResponseEntity.ok(result);
    }
}
