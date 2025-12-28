package com.example.elitetasks.controller;

import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class HomeController {
    
    @GetMapping({"/", "/home"})
    public String home() {
        return "home";
    }
    
    @GetMapping("/app")
    public String app(HttpSession session) {
        if (session.getAttribute("user") == null) {
            return "redirect:/";
        }
        return "app";
    }
}